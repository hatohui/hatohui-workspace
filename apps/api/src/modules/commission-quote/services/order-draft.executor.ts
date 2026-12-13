import { Injectable } from '@nestjs/common';
import { ProcessType } from '@prisma/client';
import type { ProcessExecutor } from '@/modules/process-queue/process-queue.constants';
import { OrderDraftService } from '@/modules/commission-quote/services/order-draft.service';

@Injectable()
export class CommissionOrderDraftExecutor implements ProcessExecutor {
  readonly type = ProcessType.COMMISSION_ORDER_DRAFT;

  constructor(private readonly drafts: OrderDraftService) {}

  execute(commissionId: string): Promise<void> {
    return this.drafts.run(commissionId);
  }
}
