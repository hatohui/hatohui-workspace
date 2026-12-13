import { Module } from '@nestjs/common';
import { UserSettingsModule } from '@/modules/user-settings/user-settings.module';
import { ProcessQueueModule } from '@/modules/process-queue/process-queue.module';
import { CommissionDeclineService } from '@/modules/commission-decline/services/commission-decline.service';
import { CommissionDeclineEmailExecutor } from '@/modules/commission-decline/services/commission-decline.executor';

@Module({
  imports: [UserSettingsModule, ProcessQueueModule],
  providers: [CommissionDeclineService, CommissionDeclineEmailExecutor],
  exports: [CommissionDeclineService, CommissionDeclineEmailExecutor],
})
export class CommissionDeclineModule {}
