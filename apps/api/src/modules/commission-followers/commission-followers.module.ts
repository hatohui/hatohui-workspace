import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { ProcessQueueModule } from '@/modules/process-queue/process-queue.module';
import { CommissionFollowersController } from '@/modules/commission-followers/commission-followers.controller';
import { CommissionFollowersService } from '@/modules/commission-followers/services/commission-followers.service';
import { CommissionFollowersEmailExecutor } from '@/modules/commission-followers/services/commission-followers.executor';

@Module({
  imports: [AuthModule, ProcessQueueModule],
  controllers: [CommissionFollowersController],
  providers: [CommissionFollowersService, CommissionFollowersEmailExecutor],
  exports: [CommissionFollowersService, CommissionFollowersEmailExecutor],
})
export class CommissionFollowersModule {}
