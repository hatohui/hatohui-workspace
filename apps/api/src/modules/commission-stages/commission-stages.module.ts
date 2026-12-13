import { Module } from '@nestjs/common';
import { AiModule } from '@/modules/ai/ai.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { CommissionStagesController } from '@/modules/commission-stages/commission-stages.controller';
import { CommissionStagesService } from '@/modules/commission-stages/services/commission-stages.service';
import { StageSuggestionsService } from '@/modules/commission-stages/services/stage-suggestions.service';

@Module({
  imports: [AuthModule, AiModule],
  controllers: [CommissionStagesController],
  providers: [CommissionStagesService, StageSuggestionsService],
  exports: [CommissionStagesService],
})
export class CommissionStagesModule {}
