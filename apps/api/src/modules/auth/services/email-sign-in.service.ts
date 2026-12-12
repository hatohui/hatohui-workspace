import {
  BadRequestException,
  GoneException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import { AppScope, type User } from '@prisma/client';
import { Database } from '@/infra/db';
import { EmailService } from '@/infra/email';
import { RedisClient } from '@/infra/redis';
import { IdentityClaimService } from '@/modules/auth/services/identity-claim.service';
import { renderSignInEmail } from '@/modules/auth/utils/sign-in-email';
import type { Env } from '@/config/env';
import {
  EMAIL_SIGN_IN_DEFAULT_REDIRECT,
  EMAIL_SIGN_IN_PATH,
  EMAIL_SIGN_IN_RATE_LIMIT,
  EMAIL_SIGN_IN_SENDER_CONFIG_TYPES,
  EMAIL_SIGN_IN_TOKEN_BYTES,
  EMAIL_SIGN_IN_TTL_SECONDS,
  ORDER_PATH_PREFIX,
} from '@/modules/auth/auth.constants';

export interface EmailSignInRequest {
  email?: string;
  accessCode?: string;
  redirectPath?: string;
  origin: string | undefined;
  ip: string;
}

/// Passwordless sign-in by a one-time link sent to an email. The answer to a
/// request is the same whether or not the email has an account or orders.
@Injectable()
export class EmailSignInService {
  private readonly logger = new Logger(EmailSignInService.name);

  constructor(
    private readonly db: Database,
    private readonly config: ConfigService<Env, true>,
    private readonly email: EmailService,
    private readonly redis: RedisClient,
    private readonly identityClaim: IdentityClaimService,
  ) {}

  async request(input: EmailSignInRequest): Promise<void> {
    const origin = this.allowedOrigin(input.origin);
    await this.assertWithinLimit(
      `ip:${input.ip}`,
      EMAIL_SIGN_IN_RATE_LIMIT.perIp,
    );
    const target = await this.targetFor(input);
    if (!target) return;
    const email = normalizeEmail(target.email);
    await this.assertWithinLimit(
      `email:${email}`,
      EMAIL_SIGN_IN_RATE_LIMIT.perEmail,
    );

    const sender = await this.loadSender();
    if (!sender) {
      this.logger.warn(
        `${EMAIL_SIGN_IN_SENDER_CONFIG_TYPES.senderEmail}/${EMAIL_SIGN_IN_SENDER_CONFIG_TYPES.senderName} not set; no sign-in link sent`,
      );
      return;
    }

    const token = randomBytes(EMAIL_SIGN_IN_TOKEN_BYTES).toString('base64url');
    await this.db.emailSignInToken.create({
      data: {
        email,
        tokenHash: hashToken(token),
        redirectPath: target.redirectPath,
        expiresAt: new Date(Date.now() + EMAIL_SIGN_IN_TTL_SECONDS * 1000),
      },
    });

    const link = `${origin}${EMAIL_SIGN_IN_PATH}?token=${token}`;
    const rendered = renderSignInEmail({
      link,
      minutes: EMAIL_SIGN_IN_TTL_SECONDS / 60,
    });
    try {
      await this.email.send({
        to: [{ email }],
        sender,
        subject: rendered.subject,
        htmlContent: rendered.html,
      });
    } catch (error) {
      this.logger.error(
        'Failed to send sign-in link',
        error instanceof Error ? error.stack : error,
      );
    }
  }

  async verify(token: string): Promise<{ user: User; redirectPath: string }> {
    const record = await this.db.emailSignInToken.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    if (!record)
      throw new BadRequestException('This sign-in link is not valid');
    if (record.usedAt || record.expiresAt.getTime() <= Date.now()) {
      throw new GoneException('This sign-in link has expired');
    }

    const claimed = await this.db.emailSignInToken.updateMany({
      where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) {
      throw new GoneException('This sign-in link has expired');
    }

    const user = await this.userFor(record.email);
    await this.identityClaim.claimFor(user);
    return {
      user,
      redirectPath: record.redirectPath ?? EMAIL_SIGN_IN_DEFAULT_REDIRECT,
    };
  }

  private async targetFor(
    input: EmailSignInRequest,
  ): Promise<{ email: string; redirectPath: string | null } | null> {
    const redirectPath = safeRedirectPath(input.redirectPath);
    if (input.email) return { email: input.email, redirectPath };
    if (!input.accessCode) return null;
    const commission = await this.db.commission.findUnique({
      where: { accessCode: input.accessCode },
      select: { client: { select: { email: true } } },
    });
    if (!commission) return null;
    return {
      email: commission.client.email,
      redirectPath: redirectPath ?? `${ORDER_PATH_PREFIX}${input.accessCode}`,
    };
  }

  private async userFor(email: string): Promise<User> {
    const existing = await this.db.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });
    if (existing) return existing;
    return this.db.user.create({
      data: { email, name: email.split('@')[0] || email },
    });
  }

  private allowedOrigin(origin: string | undefined): string {
    const allowed = this.config.get('CORS_ORIGIN', { infer: true });
    if (!origin || !allowed.includes(origin)) {
      throw new BadRequestException('Unknown site for a sign-in link');
    }
    return origin;
  }

  private async assertWithinLimit(key: string, limit: number): Promise<void> {
    const count = await this.increment(
      `${EMAIL_SIGN_IN_RATE_LIMIT.keyPrefix}:${key}`,
    );
    if (count !== null && count > limit) {
      throw new HttpException(
        'Too many sign-in links, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async increment(key: string): Promise<number | null> {
    try {
      const results = await this.redis
        .multi()
        .set(key, 0, 'EX', EMAIL_SIGN_IN_RATE_LIMIT.windowSeconds, 'NX')
        .incr(key)
        .exec();
      const [error, count] = results?.[1] ?? [];
      if (error) throw error;
      return count as number;
    } catch (error) {
      this.logger.warn(`Rate limit check skipped: ${String(error)}`);
      return null;
    }
  }

  private async loadSender(): Promise<{ email: string; name: string } | null> {
    const rows = await this.db.systemParameters.findMany({
      where: {
        scope: AppScope.ART,
        type: {
          in: [
            EMAIL_SIGN_IN_SENDER_CONFIG_TYPES.senderEmail,
            EMAIL_SIGN_IN_SENDER_CONFIG_TYPES.senderName,
          ],
        },
      },
      select: { type: true, value: true },
    });
    const values = new Map(rows.map((row) => [row.type, row.value]));
    const email = values.get(EMAIL_SIGN_IN_SENDER_CONFIG_TYPES.senderEmail);
    const name = values.get(EMAIL_SIGN_IN_SENDER_CONFIG_TYPES.senderName);
    return email && name ? { email, name } : null;
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function safeRedirectPath(path: string | undefined): string | null {
  if (!path || !path.startsWith('/')) return null;
  if (path.startsWith('//') || path.includes('\\')) return null;
  if ([...path].some((char) => char.charCodeAt(0) < 0x20)) return null;
  return path;
}
