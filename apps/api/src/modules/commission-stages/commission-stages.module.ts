import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { CommissionStagesController } from '@/modules/commission-stages/commission-stages.controller';
import { CommissionStagesService } from '@/modules/commission-stages/services/commission-stages.service';

@Module({
  imports: [AuthModule],
  controllers: [CommissionStagesController],
  providers: [CommissionStagesService],
  exports: [CommissionStagesService],
})
export class CommissionStagesModule {}
