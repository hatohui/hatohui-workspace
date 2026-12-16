import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { Request } from 'express';
import { RedisClient } from '@/infra/redis';
import { clientIpOf } from '@/common/utils/client-ip';
import type { AuthenticatedRequest } from '@/modules/auth/guards/auth.guard';
import {
  MORE_REQUEST_RATE_LIMIT,
  MORE_REQUEST_RATE_LIMIT_KEY_PREFIX,
  MORE_REQUEST_RATE_LIMIT_WINDOW_SECONDS,
} from '@/modules/commission-more/commission-more.constants';

/// A few "more pieces" requests an hour per account or address.
@Injectable()
export class MoreRequestRateLimitGuard implements CanActivate {
  private readonly logger = new Logger(MoreRequestRateLimitGuard.name);

  constructor(private readonly redis: RedisClient) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const user = (request as Partial<AuthenticatedRequest>).user;
    const subject = user ? `user:${user.id}` : `ip:${clientIpOf(request)}`;
    const count = await this.increment(
      `${MORE_REQUEST_RATE_LIMIT_KEY_PREFIX}:${subject}`,
    );
    if (count !== null && count > MORE_REQUEST_RATE_LIMIT) {
      throw new HttpException(
        'Too many requests, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }

  private async increment(key: string): Promise<number | null> {
    try {
      const results = await this.redis
        .multi()
        .set(key, 0, 'EX', MORE_REQUEST_RATE_LIMIT_WINDOW_SECONDS, 'NX')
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
}
