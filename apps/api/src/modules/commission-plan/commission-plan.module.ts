import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { CommissionStagesModule } from '@/modules/commission-stages/commission-stages.module';
import { CommissionPlanController } from '@/modules/commission-plan/commission-plan.controller';
import { OrderPlanService } from '@/modules/commission-plan/services/order-plan.service';

@Module({
  imports: [AuthModule, CommissionStagesModule],
  controllers: [CommissionPlanController],
  providers: [OrderPlanService],
  exports: [OrderPlanService],
})
export class CommissionPlanModule {}
