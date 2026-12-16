import { Injectable } from '@nestjs/common';
import { AppScope, ProcessType } from '@prisma/client';
import { Database } from '@/infra/db';
import { UserSettingsService } from '@/modules/user-settings/services/user-settings.service';
import { ProcessQueueService } from '@/modules/process-queue/services/process-queue.service';
import {
  RETENTION_PARAM_PREFIX,
  RETENTION_STATUSES,
  type RetentionStatus,
} from '@/modules/commission-purge/commission-purge.constants';
import {
  daysFrom,
  limitsFrom,
  type RetentionDays,
  type RetentionLimits,
} from '@/modules/commission-purge/utils/retention';

const DAY_MS = 86_400_000;

@Injectable()
export class CommissionPurgeService {
  constructor(
    private readonly db: Database,
    private readonly userSettings: UserSettingsService,
    private readonly processQueue: ProcessQueueService,
  ) {}

  async limits(): Promise<RetentionLimits> {
    const rows = await this.db.systemParameters.findMany({
      where: {
        scope: AppScope.ART,
        type: { startsWith: RETENTION_PARAM_PREFIX },
      },
      select: { type: true, value: true },
    });
    return limitsFrom(new Map(rows.map((row) => [row.type, row.value])));
  }

  async retention(
    artistId: string,
    limits?: RetentionLimits,
  ): Promise<RetentionDays> {
    const settings = await this.userSettings.getForScope(
      artistId,
      AppScope.ART,
    );
    return daysFrom(settings, limits ?? (await this.limits()));
  }

  async schedule(
    artistId: string,
    commissionId: string,
    status: RetentionStatus,
  ): Promise<void> {
    const days = (await this.retention(artistId))[status];
    await this.processQueue.schedule(
      ProcessType.COMMISSION_PURGE,
      commissionId,
      new Date(Date.now() + days * DAY_MS),
    );
  }

  async scheduleMany(
    artistId: string,
    commissionIds: string[],
    status: RetentionStatus,
  ): Promise<void> {
    if (commissionIds.length === 0) return;
    const days = (await this.retention(artistId))[status];
    const at = new Date(Date.now() + days * DAY_MS);
    for (const id of commissionIds) {
      await this.processQueue.schedule(ProcessType.COMMISSION_PURGE, id, at);
    }
  }

  async purgeAtFor(commissionId: string): Promise<Date | null> {
    const job = await this.processQueue.findFor(
      ProcessType.COMMISSION_PURGE,
      commissionId,
    );
    return job?.nextAttemptAt ?? null;
  }

  /** Moves queued purges of each changed status; orders with none stay as they are. */
  async rescheduleChanged(
    artistId: string,
    before: RetentionDays,
    after: RetentionDays,
  ): Promise<void> {
    for (const status of RETENTION_STATUSES) {
      if (before[status] !== after[status]) {
        await this.reschedule(artistId, status, after[status]);
      }
    }
  }

  private async reschedule(
    artistId: string,
    status: RetentionStatus,
    days: number,
  ): Promise<void> {
    const commissions = await this.db.commission.findMany({
      where: { artistId, status, purgedAt: null },
      select: {
        id: true,
        updatedAt: true,
        history: {
          where: { toStatus: status },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true },
        },
      },
    });
    const queued = await this.db.processQueue.findMany({
      where: {
        type: ProcessType.COMMISSION_PURGE,
        refId: { in: commissions.map((commission) => commission.id) },
      },
      select: { refId: true },
    });
    const hasJob = new Set(queued.map((job) => job.refId));
    for (const commission of commissions) {
      if (!hasJob.has(commission.id)) continue;
      const since = commission.history[0]?.createdAt ?? commission.updatedAt;
      await this.processQueue.schedule(
        ProcessType.COMMISSION_PURGE,
        commission.id,
        new Date(since.getTime() + days * DAY_MS),
      );
    }
  }

  cancel(commissionId: string): Promise<void> {
    return this.processQueue.clearForRef(
      ProcessType.COMMISSION_PURGE,
      commissionId,
    );
  }
}
