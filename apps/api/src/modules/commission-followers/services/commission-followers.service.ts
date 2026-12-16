import { Injectable, NotFoundException } from '@nestjs/common';
import { ProcessType, type CommissionFollower } from '@prisma/client';
import { Database } from '@/infra/db';
import { ProcessQueueService } from '@/modules/process-queue/services/process-queue.service';
import type {
  CommissionFollowerDto,
  FollowResultDto,
  MyFollowDto,
  UnsubscribeInfoDto,
} from '@/modules/commission-followers/dto/commission-follower.dto';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

@Injectable()
export class CommissionFollowersService {
  constructor(
    private readonly db: Database,
    private readonly processQueue: ProcessQueueService,
  ) {}

  async subscribe(
    artistId: string,
    rawEmail: string,
  ): Promise<FollowResultDto> {
    await this.assertArtist(artistId);
    const email = normalizeEmail(rawEmail);
    const existing = await this.db.commissionFollower.findUnique({
      where: { artistId_email: { artistId, email } },
    });
    if (existing?.isActive) return { status: 'ALREADY_FOLLOWING', email };
    await this.db.commissionFollower.upsert({
      where: { artistId_email: { artistId, email } },
      update: { isActive: true },
      create: { artistId, email },
    });
    return { status: 'ADDED', email };
  }

  async mine(artistId: string, rawEmail: string): Promise<MyFollowDto> {
    const email = normalizeEmail(rawEmail);
    const row = await this.db.commissionFollower.findUnique({
      where: { artistId_email: { artistId, email } },
      select: { isActive: true },
    });
    return { email, following: row?.isActive ?? false };
  }

  async stop(artistId: string, rawEmail: string): Promise<void> {
    await this.db.commissionFollower.updateMany({
      where: { artistId, email: normalizeEmail(rawEmail) },
      data: { isActive: false },
    });
  }

  async unsubscribeInfo(token: string): Promise<UnsubscribeInfoDto> {
    const row = await this.findByToken(token);
    const artist = await this.db.user.findUnique({
      where: { id: row.artistId },
      select: { name: true },
    });
    return {
      artistName: artist?.name ?? '',
      email: row.email,
      following: row.isActive,
    };
  }

  async setByToken(token: string, following: boolean): Promise<void> {
    const row = await this.findByToken(token);
    await this.db.commissionFollower.update({
      where: { id: row.id },
      data: { isActive: following },
    });
  }

  /** Queues the "commissions are open" email for an opening's followers. */
  announce(openingId: string): Promise<void> {
    return this.processQueue.schedule(
      ProcessType.COMMISSION_FOLLOWERS_EMAIL,
      openingId,
      new Date(),
    );
  }

  listMine(artistId: string): Promise<CommissionFollowerDto[]> {
    return this.db.commissionFollower
      .findMany({
        where: { artistId, isActive: true },
        orderBy: { createdAt: 'desc' },
      })
      .then((rows) => rows.map(toDto));
  }

  private async findByToken(token: string): Promise<CommissionFollower> {
    const row = await this.db.commissionFollower.findUnique({
      where: { unsubscribeToken: token },
    });
    if (!row) throw new NotFoundException('Unknown unsubscribe link');
    return row;
  }

  private async assertArtist(artistId: string): Promise<void> {
    const artist = await this.db.user.findUnique({
      where: { id: artistId },
      select: { id: true },
    });
    if (!artist) throw new NotFoundException('Unknown artist');
  }
}

function toDto(row: CommissionFollower): CommissionFollowerDto {
  return {
    id: row.id,
    email: row.email,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
  };
}
