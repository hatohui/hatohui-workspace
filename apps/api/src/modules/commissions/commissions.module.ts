import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { UserSettingsModule } from '@/modules/user-settings/user-settings.module';
import { CommissionOpeningsModule } from '@/modules/commission-openings/commission-openings.module';
import { CommissionPricingModule } from '@/modules/commission-pricing/commission-pricing.module';
import { ClientsModule } from '@/modules/clients/clients.module';
import { CommissionAttachmentsModule } from '@/modules/commission-attachments/commission-attachments.module';
import { CommissionPurgeModule } from '@/modules/commission-purge/commission-purge.module';
import { CommissionDeclineModule } from '@/modules/commission-decline/commission-decline.module';
import { ArtistTermsModule } from '@/modules/artist-terms/artist-terms.module';
import { CommissionMoreModule } from '@/modules/commission-more/commission-more.module';
import { OrderFormsModule } from '@/modules/order-forms/order-forms.module';
import { CommissionQuoteModule } from '@/modules/commission-quote/commission-quote.module';
import { CommissionPlanModule } from '@/modules/commission-plan/commission-plan.module';
import { CommissionsController } from '@/modules/commissions/commissions.controller';
import { CommissionsService } from '@/modules/commissions/services/commissions.service';

@Module({
  imports: [
    AuthModule,
    UserSettingsModule,
    CommissionOpeningsModule,
    CommissionPricingModule,
    ClientsModule,
    CommissionAttachmentsModule,
    CommissionPurgeModule,
    CommissionDeclineModule,
    OrderFormsModule,
    CommissionPlanModule,
    CommissionQuoteModule,
    ArtistTermsModule,
    CommissionMoreModule,
  ],
  controllers: [CommissionsController],
  providers: [CommissionsService],
  exports: [CommissionsService],
})
export class CommissionsModule {}
