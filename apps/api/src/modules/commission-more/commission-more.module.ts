import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { ClientsModule } from '@/modules/clients/clients.module';
import { UserSettingsModule } from '@/modules/user-settings/user-settings.module';
import { CommissionMoreController } from '@/modules/commission-more/commission-more.controller';
import { CommissionMoreService } from '@/modules/commission-more/services/commission-more.service';
import { MoreRequestRateLimitGuard } from '@/modules/commission-more/guards/more-request-rate-limit.guard';

@Module({
  imports: [AuthModule, ClientsModule, UserSettingsModule],
  controllers: [CommissionMoreController],
  providers: [CommissionMoreService, MoreRequestRateLimitGuard],
  exports: [CommissionMoreService],
})
export class CommissionMoreModule {}
