import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { ProcessQueueModule } from '@/modules/process-queue/process-queue.module';
import { CommissionPurgeModule } from '@/modules/commission-purge/commission-purge.module';
import { CommissionFollowersModule } from '@/modules/commission-followers/commission-followers.module';
import { CommissionDeclineModule } from '@/modules/commission-decline/commission-decline.module';
import { CommissionOpeningsController } from '@/modules/commission-openings/commission-openings.controller';
import { CommissionOpeningsService } from '@/modules/commission-openings/services/commission-openings.service';
import {
  CommissionOpeningCloseExecutor,
  CommissionOpeningOpenExecutor,
} from '@/modules/commission-openings/services/commission-opening.executors';

@Module({
  imports: [
    AuthModule,
    ProcessQueueModule,
    CommissionDeclineModule,
    CommissionPurgeModule,
    CommissionFollowersModule,
  ],
  controllers: [CommissionOpeningsController],
  providers: [
    CommissionOpeningsService,
    CommissionOpeningOpenExecutor,
    CommissionOpeningCloseExecutor,
  ],
  exports: [
    CommissionOpeningsService,
    CommissionOpeningOpenExecutor,
    CommissionOpeningCloseExecutor,
  ],
})
export class CommissionOpeningsModule {}
