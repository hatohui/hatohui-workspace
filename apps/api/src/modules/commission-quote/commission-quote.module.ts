import { Module } from '@nestjs/common';
import { AiModule } from '@/modules/ai/ai.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { CommissionPlanModule } from '@/modules/commission-plan/commission-plan.module';
import { CommissionStagesModule } from '@/modules/commission-stages/commission-stages.module';
import { ProcessQueueModule } from '@/modules/process-queue/process-queue.module';
import {
  ClientQuoteController,
  CommissionQuoteController,
} from '@/modules/commission-quote/commission-quote.controller';
import { CommissionOrderDraftExecutor } from '@/modules/commission-quote/services/order-draft.executor';
import { OrderDraftService } from '@/modules/commission-quote/services/order-draft.service';
import { QuoteBasisService } from '@/modules/commission-quote/services/quote-basis.service';
import { QuoteReviewService } from '@/modules/commission-quote/services/quote-review.service';

@Module({
  imports: [
    AuthModule,
    AiModule,
    CommissionPlanModule,
    CommissionStagesModule,
    ProcessQueueModule,
  ],
  controllers: [CommissionQuoteController, ClientQuoteController],
  providers: [
    QuoteBasisService,
    OrderDraftService,
    QuoteReviewService,
    CommissionOrderDraftExecutor,
  ],
  exports: [QuoteReviewService, CommissionOrderDraftExecutor],
})
export class CommissionQuoteModule {}
