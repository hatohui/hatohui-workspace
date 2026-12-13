import { Injectable } from '@nestjs/common';
import { AppScope, CommissionStatus, ProcessType } from '@prisma/client';
import { Database } from '@/infra/db';
import { EmailService } from '@/infra/email';
import type { ProcessExecutor } from '@/modules/process-queue/process-queue.constants';
import { DECLINE_EMAIL_TEMPLATE_CONFIG_TYPE } from '@/modules/commission-decline/commission-decline.constants';

/// Sends the decline email once the undo window has passed. A request that
/// was restored or already emailed is left alone.
@Injectable()
export class CommissionDeclineEmailExecutor implements ProcessExecutor {
  readonly type = ProcessType.COMMISSION_DECLINE_EMAIL;

  constructor(
    private readonly db: Database,
    private readonly email: EmailService,
  ) {}

  async execute(commissionId: string): Promise<void> {
    const commission = await this.db.commission.findUnique({
      where: { id: commissionId },
      include: {
        client: true,
        artist: { select: { name: true } },
        detail: { include: { commissionType: true } },
      },
    });
    if (!commission?.detail) return;
    if (commission.status !== CommissionStatus.DECLINED) return;
    if (commission.detail.declineEmailSentAt || commission.purgedAt) return;

    const templateId = await this.templateId();
    if (!templateId) return;

    await this.email.sendTemplateEmail({
      to: [{ email: commission.client.email, name: commission.client.name }],
      templateId,
      params: {
        clientName: commission.client.name,
        artistName: commission.artist.name,
        type:
          commission.detail.commissionType?.label ??
          commission.detail.commissionType?.key ??
          null,
      },
    });
    await this.db.commissionDetail.update({
      where: { commissionId },
      data: { declineEmailSentAt: new Date() },
    });
  }

  private async templateId(): Promise<number | null> {
    const config = await this.db.systemParameters.findUnique({
      where: {
        type_scope: {
          type: DECLINE_EMAIL_TEMPLATE_CONFIG_TYPE,
          scope: AppScope.ART,
        },
      },
    });
    const parsed = config ? Number(config.value) : NaN;
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }
}
