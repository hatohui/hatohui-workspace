import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { CommissionPricingModule } from '@/modules/commission-pricing/commission-pricing.module';
import { OrderFormsController } from '@/modules/order-forms/order-forms.controller';
import { OrderFormsService } from '@/modules/order-forms/services/order-forms.service';

@Module({
  imports: [AuthModule, CommissionPricingModule],
  controllers: [OrderFormsController],
  providers: [OrderFormsService],
  exports: [OrderFormsService],
})
export class OrderFormsModule {}
