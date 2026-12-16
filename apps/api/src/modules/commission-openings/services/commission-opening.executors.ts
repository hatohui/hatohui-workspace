import { Injectable } from '@nestjs/common';
import { ProcessType } from '@prisma/client';
import type { ProcessExecutor } from '@/modules/process-queue/process-queue.constants';
import { CommissionOpeningsService } from '@/modules/commission-openings/services/commission-openings.service';

/// Opens a scheduled opening once its start time comes.
@Injectable()
export class CommissionOpeningOpenExecutor implements ProcessExecutor {
  readonly type = ProcessType.COMMISSION_OPENING_OPEN;

  constructor(private readonly openings: CommissionOpeningsService) {}

  execute(openingId: string): Promise<void> {
    return this.openings.openIfDue(openingId);
  }
}

/// Closes a timed opening once its close time passes.
@Injectable()
export class CommissionOpeningCloseExecutor implements ProcessExecutor {
  readonly type = ProcessType.COMMISSION_OPENING_CLOSE;

  constructor(private readonly openings: CommissionOpeningsService) {}

  execute(openingId: string): Promise<void> {
    return this.openings.closeIfDue(openingId);
  }
}
