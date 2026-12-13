import { Injectable } from '@nestjs/common';
import { ProcessType } from '@prisma/client';
import { ProcessQueueService } from '@/modules/process-queue/services/process-queue.service';
import { UserSettingsService } from '@/modules/user-settings/services/user-settings.service';
import { USER_SETTING_TYPES } from '@/modules/user-settings/user-settings.constants';
import { DECLINE_EMAIL_DELAY_MS } from '@/modules/commission-decline/commission-decline.constants';

/// Queues the optional decline email, so an undo can still stop it.
@Injectable()
export class CommissionDeclineService {
  constructor(
    private readonly userSettings: UserSettingsService,
    private readonly processQueue: ProcessQueueService,
  ) {}

  async isEmailOn(artistId: string): Promise<boolean> {
    const setting = USER_SETTING_TYPES.commissionDeclineEmail;
    const value = await this.userSettings.get(
      artistId,
      setting.scope,
      setting.type,
    );
    return value === 'true';
  }

  /// Returns whether an email was queued
  async queueEmail(artistId: string, commissionId: string): Promise<boolean> {
    if (!(await this.isEmailOn(artistId))) return false;
    await this.processQueue.schedule(
      ProcessType.COMMISSION_DECLINE_EMAIL,
      commissionId,
      new Date(Date.now() + DECLINE_EMAIL_DELAY_MS),
    );
    return true;
  }

  async cancelEmail(commissionId: string): Promise<void> {
    await this.processQueue.clearForRef(
      ProcessType.COMMISSION_DECLINE_EMAIL,
      commissionId,
    );
  }
}
