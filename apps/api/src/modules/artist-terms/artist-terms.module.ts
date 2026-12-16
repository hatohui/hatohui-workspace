import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { ArtistTermsController } from '@/modules/artist-terms/artist-terms.controller';
import { ArtistTermsService } from '@/modules/artist-terms/services/artist-terms.service';

@Module({
  imports: [AuthModule],
  controllers: [ArtistTermsController],
  providers: [ArtistTermsService],
  exports: [ArtistTermsService],
})
export class ArtistTermsModule {}
