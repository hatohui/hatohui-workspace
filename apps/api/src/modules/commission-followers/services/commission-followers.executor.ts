import { Injectable } from '@nestjs/common';
import { AppScope, CommissionOpeningStatus, ProcessType } from '@prisma/client';
import { Database } from '@/infra/db';
import { EmailService } from '@/infra/email';
import type { ProcessExecutor } from '@/modules/process-queue/process-queue.constants';
import { ProcessQueueService } from '@/modules/process-queue/services/process-queue.service';
import {
  DEFAULT_FOLLOWERS_BATCH_SIZE,
  DEFAULT_SITE_URL,
  FOLLOWERS_BATCH_SIZE_TYPE,
  FOLLOWERS_SITE_URL_TYPE,
  FOLLOWERS_TEMPLATE_CONFIG_TYPE,
  NEXT_BATCH_DELAY_MS,
} from '@/modules/commission-followers/commission-followers.constants';

/// Emails an opening's followers in batches. Each follower is marked as it
/// is sent, so a retry or a second run never emails anyone twice.
@Injectable()
export class CommissionFollowersEmailExecutor implements ProcessExecutor {
  readonly type = ProcessType.COMMISSION_FOLLOWERS_EMAIL;

  constructor(
    private readonly db: Database,
    private readonly email: EmailService,
    private readonly processQueue: ProcessQueueService,
  ) {}

  async execute(openingId: string): Promise<void> {
    const opening = await this.db.commissionOpening.findUnique({
      where: { id: openingId },
      include: { artist: { select: { name: true } } },
    });
    if (!opening || opening.followersNotifiedAt) return;
    if (opening.status !== CommissionOpeningStatus.OPEN) return;

    const config = await this.config();
    if (!config.templateId) return;

    const followers = await this.db.commissionFollower.findMany({
      where: {
        artistId: opening.artistId,
        isActive: true,
        OR: [
          { lastNotifiedOpeningId: null },
          { lastNotifiedOpeningId: { not: openingId } },
        ],
      },
      orderBy: { createdAt: 'asc' },
      take: config.batchSize + 1,
    });
    const batch = followers.slice(0, config.batchSize);

    for (const follower of batch) {
      await this.email.sendTemplateEmail({
        to: [{ email: follower.email }],
        templateId: config.templateId,
        params: {
          artistName: opening.artist.name,
          title: opening.postTitle,
          closesAt: opening.closesAt?.toISOString() ?? null,
          slotCap: opening.slotCap,
          orderUrl: `${config.siteUrl}/commission`,
          unsubscribeUrl: `${config.siteUrl}/unsubscribe/${follower.unsubscribeToken}`,
        },
      });
      await this.db.commissionFollower.update({
        where: { id: follower.id },
        data: { lastNotifiedOpeningId: openingId },
      });
    }

    if (followers.length > batch.length) {
      await this.processQueue.schedule(
        this.type,
        openingId,
        new Date(Date.now() + NEXT_BATCH_DELAY_MS),
      );
      return;
    }
    await this.db.commissionOpening.update({
      where: { id: openingId },
      data: { followersNotifiedAt: new Date() },
    });
  }

  private async config() {
    const rows = await this.db.systemParameters.findMany({
      where: {
        scope: AppScope.ART,
        type: {
          in: [
            FOLLOWERS_TEMPLATE_CONFIG_TYPE,
            FOLLOWERS_BATCH_SIZE_TYPE,
            FOLLOWERS_SITE_URL_TYPE,
          ],
        },
      },
      select: { type: true, value: true },
    });
    const values = new Map(rows.map((row) => [row.type, row.value]));
    const positive = (type: string) => {
      const parsed = Number(values.get(type));
      return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
    };
    return {
      templateId: positive(FOLLOWERS_TEMPLATE_CONFIG_TYPE),
      batchSize:
        positive(FOLLOWERS_BATCH_SIZE_TYPE) ?? DEFAULT_FOLLOWERS_BATCH_SIZE,
      siteUrl: (
        values.get(FOLLOWERS_SITE_URL_TYPE) ?? DEFAULT_SITE_URL
      ).replace(/\/+$/, ''),
    };
  }
}
