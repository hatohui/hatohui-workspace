import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  AppScope,
  type CommissionMoreRequest,
  type Prisma,
  type User,
} from '@prisma/client';
import { Database } from '@/infra/db';
import { EmailService } from '@/infra/email';
import { ClientIdentityService } from '@/modules/clients/services/client-identity.service';
import { UserSettingsService } from '@/modules/user-settings/services/user-settings.service';
import { USER_SETTING_TYPES } from '@/modules/user-settings/user-settings.constants';
import {
  DEFAULT_MAX_UNCONFIRMED,
  MAX_UNCONFIRMED_CONFIG_TYPE,
  MORE_REQUEST_EMAIL_TEMPLATE_CONFIG_TYPE,
  UNCONFIRMED_LIMIT_CODE,
  UNCONFIRMED_STATUSES,
} from '@/modules/commission-more/commission-more.constants';
import type {
  ArtistMoreRequestDto,
  ClientMoreRequestDto,
  MoreRequestDto,
  MoreRequestSentDto,
  RequestMoreFromFormDto,
  RequestMorePiecesDto,
  UnconfirmedLimitDto,
} from '@/modules/commission-more/dto/commission-more.dto';

const OPEN_ORDER_SELECT = {
  id: true,
  artistId: true,
  publicCode: true,
  client: { select: { name: true, email: true } },
} satisfies Prisma.CommissionSelect;

type OpenOrder = Prisma.CommissionGetPayload<{
  select: typeof OPEN_ORDER_SELECT;
}>;

/// Limits how many requests a client may have waiting, and lets them ask
/// for more pieces instead of sending another.
@Injectable()
export class CommissionMoreService {
  private readonly logger = new Logger(CommissionMoreService.name);

  constructor(
    private readonly db: Database,
    private readonly email: EmailService,
    private readonly userSettings: UserSettingsService,
    private readonly clientIdentity: ClientIdentityService,
  ) {}

  async maxUnconfirmed(): Promise<number> {
    const config = await this.db.systemParameters.findUnique({
      where: {
        type_scope: { type: MAX_UNCONFIRMED_CONFIG_TYPE, scope: AppScope.ART },
      },
    });
    const parsed = config ? Number(config.value) : NaN;
    return Number.isInteger(parsed) && parsed > 0
      ? parsed
      : DEFAULT_MAX_UNCONFIRMED;
  }

  /** Refuses a new request once the client has the most waiting. */
  async assertUnderLimit(artistId: string, clientId: string): Promise<void> {
    const [limit, count] = await Promise.all([
      this.maxUnconfirmed(),
      this.unconfirmedCount(artistId, [clientId]),
    ]);
    if (count < limit) return;
    throw new ConflictException({
      statusCode: 409,
      error: 'Conflict',
      code: UNCONFIRMED_LIMIT_CODE,
      limit,
      message: `You already have ${count} requests waiting for the artist. Wait until one is confirmed, or ask for more.`,
    });
  }

  async limitForUser(
    user: User,
    artistId: string,
  ): Promise<UnconfirmedLimitDto> {
    const clientIds = await this.clientIdsOf(user);
    const [limit, count, open] = await Promise.all([
      this.maxUnconfirmed(),
      this.unconfirmedCount(artistId, clientIds),
      this.db.commissionMoreRequest.count({
        where: {
          handledAt: null,
          commission: { artistId, clientId: { in: clientIds } },
        },
      }),
    ]);
    return { count, limit, moreRequested: open > 0 };
  }

  /** From the order form: tied to the client's newest waiting request. */
  async requestFromForm(
    dto: RequestMoreFromFormDto,
    user: User | null,
  ): Promise<MoreRequestSentDto> {
    const clientIds = user
      ? await this.clientIdsOf(user)
      : await this.clientIdsForEmail(
          dto.clientEmail?.trim() ||
            (await this.clientIdentity.emailOnFile(dto.matchedProfileId)),
        );
    const order =
      clientIds.length === 0
        ? null
        : await this.db.commission.findFirst({
            where: {
              artistId: dto.artistId,
              clientId: { in: clientIds },
              status: { in: UNCONFIRMED_STATUSES },
            },
            orderBy: { createdAt: 'desc' },
            select: OPEN_ORDER_SELECT,
          });
    // The answer is the same either way, so it never tells whether an
    // email has orders with this artist.
    if (order) await this.openOn(order, dto.message);
    return { sent: true };
  }

  async requestByCode(
    code: string,
    dto: RequestMorePiecesDto,
  ): Promise<MoreRequestDto> {
    const order = await this.db.commission.findUnique({
      where: { accessCode: code },
      select: OPEN_ORDER_SELECT,
    });
    if (!order) throw new NotFoundException('Commission not found');
    return toDto(await this.openOn(order, dto.message));
  }

  async openByCode(code: string): Promise<ClientMoreRequestDto> {
    const order = await this.db.commission.findUnique({
      where: { accessCode: code },
      select: {
        moreRequests: {
          where: { handledAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    if (!order) throw new NotFoundException('Commission not found');
    const [request] = order.moreRequests;
    return { request: request ? toDto(request) : null };
  }

  async listForOrder(
    artistId: string,
    commissionId: string,
  ): Promise<ArtistMoreRequestDto[]> {
    const order = await this.db.commission.findFirst({
      where: { id: commissionId, artistId },
      select: { id: true },
    });
    if (!order) throw new NotFoundException('Commission not found');
    return this.list({ commissionId });
  }

  async listForClient(
    artistId: string,
    clientId: string,
  ): Promise<ArtistMoreRequestDto[]> {
    return this.list({ commission: { artistId, clientId } });
  }

  async markHandled(
    artistId: string,
    id: string,
  ): Promise<ArtistMoreRequestDto> {
    const request = await this.db.commissionMoreRequest.findFirst({
      where: { id, commission: { artistId } },
    });
    if (!request) throw new NotFoundException('Request not found');
    const updated = await this.db.commissionMoreRequest.update({
      where: { id },
      data: { handledAt: request.handledAt ?? new Date() },
      include: { commission: { select: { id: true, publicCode: true } } },
    });
    return {
      ...toDto(updated),
      commissionId: updated.commission.id,
      publicCode: updated.commission.publicCode,
    };
  }

  private async list(
    where: Prisma.CommissionMoreRequestWhereInput,
  ): Promise<ArtistMoreRequestDto[]> {
    const rows = await this.db.commissionMoreRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { commission: { select: { id: true, publicCode: true } } },
    });
    return rows.map((row) => ({
      ...toDto(row),
      commissionId: row.commission.id,
      publicCode: row.commission.publicCode,
    }));
  }

  /** One open request per order: a second press returns the first. */
  private async openOn(
    order: OpenOrder,
    message: string | undefined,
  ): Promise<CommissionMoreRequest> {
    const existing = await this.db.commissionMoreRequest.findFirst({
      where: { commissionId: order.id, handledAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) return existing;
    const request = await this.db.commissionMoreRequest.create({
      data: { commissionId: order.id, message: message?.trim() || null },
    });
    await this.notifyArtist(order, request).catch((error: unknown) =>
      this.logger.warn(`More-pieces email failed: ${String(error)}`),
    );
    return request;
  }

  private unconfirmedCount(
    artistId: string,
    clientIds: string[],
  ): Promise<number> {
    if (clientIds.length === 0) return Promise.resolve(0);
    return this.db.commission.count({
      where: {
        artistId,
        clientId: { in: clientIds },
        status: { in: UNCONFIRMED_STATUSES },
      },
    });
  }

  private async clientIdsOf(user: User): Promise<string[]> {
    const clients = await this.db.client.findMany({
      where: {
        OR: [
          { userId: user.id },
          { email: { equals: user.email, mode: 'insensitive' } },
        ],
      },
      select: { id: true },
    });
    return clients.map((client) => client.id);
  }

  private async clientIdsForEmail(
    email: string | undefined,
  ): Promise<string[]> {
    if (!email) return [];
    const client = await this.db.client.findUnique({
      where: { email },
      select: { id: true },
    });
    return client ? [client.id] : [];
  }

  private async notifyArtist(
    order: OpenOrder,
    request: CommissionMoreRequest,
  ): Promise<void> {
    const [to, templateId] = await Promise.all([
      this.notificationEmailFor(order.artistId),
      this.templateId(),
    ]);
    if (!to || !templateId) return;
    await this.email.sendTemplateEmail({
      to: [{ email: to }],
      templateId,
      params: {
        commissionId: order.id,
        publicCode: order.publicCode,
        clientName: order.client.name,
        clientEmail: order.client.email,
        message: request.message ?? '',
      },
    });
  }

  private async notificationEmailFor(artistId: string): Promise<string | null> {
    const setting = USER_SETTING_TYPES.commissionNotificationEmail;
    const configured = await this.userSettings.get(
      artistId,
      setting.scope,
      setting.type,
    );
    if (configured) return configured;
    const artist = await this.db.user.findUnique({
      where: { id: artistId },
      select: { email: true },
    });
    return artist?.email ?? null;
  }

  private async templateId(): Promise<number | null> {
    const config = await this.db.systemParameters.findUnique({
      where: {
        type_scope: {
          type: MORE_REQUEST_EMAIL_TEMPLATE_CONFIG_TYPE,
          scope: AppScope.ART,
        },
      },
    });
    const parsed = config ? Number(config.value) : NaN;
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }
}

function toDto(request: CommissionMoreRequest): MoreRequestDto {
  return {
    id: request.id,
    message: request.message,
    handledAt: request.handledAt?.toISOString() ?? null,
    createdAt: request.createdAt.toISOString(),
  };
}
