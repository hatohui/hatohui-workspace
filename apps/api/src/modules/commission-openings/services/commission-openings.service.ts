import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Database } from '@/infra/db';
import {
  CommissionOpening,
  CommissionOpeningCloseReason,
  CommissionOpeningStatus,
  CommissionStatus,
  ProcessType,
} from '@prisma/client';
import {
  CommissionOpeningDto,
  UpsertCommissionOpeningDto,
} from '@/modules/commission-openings/dto/commission-opening.dto';
import {
  ACTIVE_STATUSES,
  DECLINED_AT_CLOSE_NOTE,
  SLOT_END_MODES,
  SLOT_TAKEN_STATUSES,
  TIME_END_MODES,
} from '@/modules/commission-openings/commission-openings.constants';
import {
  isDueToClose,
  isDueToOpen,
  openingRulesProblem,
} from '@/modules/commission-openings/utils/opening-rules';
import { ProcessQueueService } from '@/modules/process-queue/services/process-queue.service';
import { CommissionDeclineService } from '@/modules/commission-decline/services/commission-decline.service';
import { CommissionPurgeService } from '@/modules/commission-purge/services/commission-purge.service';
import { CommissionFollowersService } from '@/modules/commission-followers/services/commission-followers.service';

@Injectable()
export class CommissionOpeningsService {
  private readonly logger = new Logger(CommissionOpeningsService.name);

  constructor(
    private readonly db: Database,
    private readonly processQueue: ProcessQueueService,
    private readonly decline: CommissionDeclineService,
    private readonly purge: CommissionPurgeService,
    private readonly followers: CommissionFollowersService,
  ) {}

  /** The opening a storefront should show for an artist: the open one, else the
   * next scheduled one, else the most recently closed one so the page can say
   * when requests were last accepted. Null only if the artist has never opened. */
  async getCurrent(artistId: string): Promise<CommissionOpeningDto | null> {
    await this.settleDue(artistId);
    const opening =
      (await this.db.commissionOpening.findFirst({
        where: { artistId, status: CommissionOpeningStatus.OPEN },
      })) ??
      (await this.db.commissionOpening.findFirst({
        where: { artistId, status: CommissionOpeningStatus.SCHEDULED },
        orderBy: { scheduledAt: 'asc' },
      })) ??
      (await this.db.commissionOpening.findFirst({
        where: { artistId, status: CommissionOpeningStatus.CLOSED },
        orderBy: { closedAt: 'desc' },
      }));
    if (!opening) return null;
    return this.toDto(opening);
  }

  async openIdFor(artistId: string): Promise<string | null> {
    await this.settleDue(artistId);
    const opening = await this.db.commissionOpening.findFirst({
      where: { artistId, status: CommissionOpeningStatus.OPEN },
      select: { id: true },
    });
    return opening?.id ?? null;
  }

  async listMine(artistId: string): Promise<CommissionOpeningDto[]> {
    await this.settleDue(artistId);
    const rows = await this.db.commissionOpening.findMany({
      where: { artistId },
      orderBy: { createdAt: 'desc' },
    });
    return Promise.all(rows.map((row) => this.toDto(row)));
  }

  async create(
    artistId: string,
    dto: UpsertCommissionOpeningDto,
  ): Promise<CommissionOpeningDto> {
    await this.settleDue(artistId);
    await this.assertNoActiveOpening(artistId);

    const scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : null;
    const opensNow = !scheduledAt || scheduledAt.getTime() <= Date.now();
    this.assertRules({
      ...dto,
      scheduledAt: opensNow ? null : dto.scheduledAt,
    });

    const row = await this.db.commissionOpening.create({
      data: {
        artistId,
        endMode: dto.endMode,
        status: opensNow
          ? CommissionOpeningStatus.OPEN
          : CommissionOpeningStatus.SCHEDULED,
        scheduledAt,
        openedAt: opensNow ? new Date() : null,
        ...this.closeSettings(dto),
        postTitle: dto.postTitle?.trim() || null,
        postBody: dto.postBody ?? undefined,
      },
    });
    await this.scheduleJobs(row);
    return this.toDto(row);
  }

  async update(
    artistId: string,
    id: string,
    dto: UpsertCommissionOpeningDto,
  ): Promise<CommissionOpeningDto> {
    await this.settleDue(artistId);
    const existing = await this.assertOwned(artistId, id);
    if (existing.status === CommissionOpeningStatus.CLOSED) {
      throw new BadRequestException('A closed opening cannot be edited');
    }

    const isOpen = existing.status === CommissionOpeningStatus.OPEN;
    // An open opening has already started; only a scheduled one can move.
    const scheduledAt = isOpen
      ? existing.scheduledAt
      : dto.scheduledAt
        ? new Date(dto.scheduledAt)
        : null;
    const opensNow =
      !isOpen && (!scheduledAt || scheduledAt.getTime() <= Date.now());
    this.assertRules(
      {
        ...dto,
        scheduledAt: isOpen || opensNow ? null : scheduledAt?.toISOString(),
      },
      isOpen ? await this.slotsTaken(id) : 0,
    );

    const row = await this.db.commissionOpening.update({
      where: { id },
      data: {
        endMode: dto.endMode,
        scheduledAt,
        ...(opensNow
          ? { status: CommissionOpeningStatus.OPEN, openedAt: new Date() }
          : {}),
        ...this.closeSettings(dto),
        postTitle: dto.postTitle?.trim() || null,
        postBody: dto.postBody ?? undefined,
      },
    });
    await this.scheduleJobs(row);
    return this.toDto(row);
  }

  async open(artistId: string, id: string): Promise<CommissionOpeningDto> {
    const existing = await this.assertOwned(artistId, id);
    if (existing.status !== CommissionOpeningStatus.SCHEDULED) {
      throw new BadRequestException('Only a scheduled opening can be opened');
    }
    await this.openRow(existing);
    return this.toDto(await this.assertOwned(artistId, id));
  }

  async close(artistId: string, id: string): Promise<CommissionOpeningDto> {
    const existing = await this.assertOwned(artistId, id);
    if (existing.status !== CommissionOpeningStatus.OPEN) {
      throw new BadRequestException('Only an open opening can be closed');
    }
    await this.closeRow(existing, CommissionOpeningCloseReason.MANUAL);
    return this.toDto(await this.assertOwned(artistId, id));
  }

  async remove(artistId: string, id: string): Promise<void> {
    await this.assertOwned(artistId, id);
    const hasCommissions = await this.db.commission.findFirst({
      where: { commissionOpeningId: id },
      select: { id: true },
    });
    if (hasCommissions) {
      throw new BadRequestException(
        'Cannot delete an opening that already has commissions attached',
      );
    }
    await this.clearJobs(id);
    await this.db.commissionOpening.delete({ where: { id } });
  }

  /// Called by CommissionsService after a status transition — closes an
  /// opening with a slot cap once enough slots are taken. Silently does
  /// nothing for any other shape of opening, since most calls are a no-op.
  async maybeAutoCloseForSlotCap(commissionOpeningId: string): Promise<void> {
    const opening = await this.db.commissionOpening.findUnique({
      where: { id: commissionOpeningId },
    });
    if (
      !opening ||
      opening.status !== CommissionOpeningStatus.OPEN ||
      !SLOT_END_MODES.includes(opening.endMode) ||
      !opening.slotCap
    ) {
      return;
    }
    if ((await this.slotsTaken(opening.id)) >= opening.slotCap) {
      await this.closeRow(opening, CommissionOpeningCloseReason.SLOTS);
    }
  }

  /// Queue job: opens the opening if its time has come. Safe to run twice.
  async openIfDue(id: string): Promise<void> {
    const row = await this.db.commissionOpening.findUnique({ where: { id } });
    if (row && isDueToOpen(row, new Date())) await this.openRow(row);
  }

  /// Queue job: closes the opening if its time is up. Safe to run twice.
  async closeIfDue(id: string): Promise<void> {
    const row = await this.db.commissionOpening.findUnique({ where: { id } });
    if (row && isDueToClose(row, new Date())) {
      await this.closeRow(row, CommissionOpeningCloseReason.TIME);
    }
  }

  /** Opens and closes whatever is due for this artist, so a page or a request
   * never sees a stale state while the queue job is still waiting to run. */
  private async settleDue(artistId: string): Promise<void> {
    const rows = await this.db.commissionOpening.findMany({
      where: { artistId, status: { in: ACTIVE_STATUSES } },
    });
    const now = new Date();
    for (const row of rows) {
      if (isDueToOpen(row, now)) {
        const opened = await this.openRow(row);
        if (opened && isDueToClose(opened, now)) {
          await this.closeRow(opened, CommissionOpeningCloseReason.TIME);
        }
      } else if (isDueToClose(row, now)) {
        await this.closeRow(row, CommissionOpeningCloseReason.TIME);
      }
    }
  }

  private async openRow(
    row: CommissionOpening,
  ): Promise<CommissionOpening | null> {
    const claimed = await this.db.commissionOpening.updateMany({
      where: { id: row.id, status: CommissionOpeningStatus.SCHEDULED },
      data: { status: CommissionOpeningStatus.OPEN, openedAt: new Date() },
    });
    await this.processQueue.clearForRef(
      ProcessType.COMMISSION_OPENING_OPEN,
      row.id,
    );
    if (claimed.count === 0) return null;
    await this.followers.announce(row.id);
    return this.db.commissionOpening.findUnique({ where: { id: row.id } });
  }

  /** Closes the opening and declines every request still waiting on it. The
   * status guard makes a second close (by hand, tick or slot cap) a no-op. */
  private async closeRow(
    row: CommissionOpening,
    reason: CommissionOpeningCloseReason,
  ): Promise<void> {
    const claimed = await this.db.commissionOpening.updateMany({
      where: { id: row.id, status: CommissionOpeningStatus.OPEN },
      data: {
        status: CommissionOpeningStatus.CLOSED,
        closedAt: new Date(),
        closeReason: reason,
      },
    });
    await this.clearJobs(row.id);
    if (claimed.count === 0) return;

    const pending = await this.db.commission.findMany({
      where: {
        commissionOpeningId: row.id,
        status: CommissionStatus.PENDING,
        purgedAt: null,
      },
      select: { id: true },
    });
    const ids = pending.map((commission) => commission.id);

    await this.db.$transaction([
      this.db.commission.updateMany({
        where: { id: { in: ids }, status: CommissionStatus.PENDING },
        data: { status: CommissionStatus.DECLINED },
      }),
      this.db.commissionStatusHistory.createMany({
        data: ids.map((commissionId) => ({
          commissionId,
          fromStatus: CommissionStatus.PENDING,
          toStatus: CommissionStatus.DECLINED,
          changedById: row.artistId,
          note: DECLINED_AT_CLOSE_NOTE,
        })),
      }),
      this.db.commissionOpening.update({
        where: { id: row.id },
        data: { declinedAtClose: ids.length },
      }),
    ]);

    await this.purge
      .scheduleMany(row.artistId, ids, CommissionStatus.DECLINED)
      .catch((error) => {
        this.logger.warn(`Purge not queued for opening ${row.id}: ${error}`);
      });

    for (const id of ids) {
      // One failed queue write shouldn't stop the other clients' emails.
      await this.decline.queueEmail(row.artistId, id).catch((error) => {
        this.logger.warn(`Decline email not queued for ${id}: ${error}`);
      });
    }
  }

  private async scheduleJobs(row: CommissionOpening): Promise<void> {
    if (
      row.status === CommissionOpeningStatus.OPEN &&
      !row.followersNotifiedAt
    ) {
      await this.followers.announce(row.id);
    }
    if (row.status === CommissionOpeningStatus.SCHEDULED && row.scheduledAt) {
      await this.processQueue.schedule(
        ProcessType.COMMISSION_OPENING_OPEN,
        row.id,
        row.scheduledAt,
      );
    } else {
      await this.processQueue.clearForRef(
        ProcessType.COMMISSION_OPENING_OPEN,
        row.id,
      );
    }

    if (TIME_END_MODES.includes(row.endMode) && row.closesAt) {
      await this.processQueue.schedule(
        ProcessType.COMMISSION_OPENING_CLOSE,
        row.id,
        row.closesAt,
      );
    } else {
      await this.processQueue.clearForRef(
        ProcessType.COMMISSION_OPENING_CLOSE,
        row.id,
      );
    }
  }

  private async clearJobs(id: string): Promise<void> {
    await this.processQueue.clearForRef(
      ProcessType.COMMISSION_OPENING_OPEN,
      id,
    );
    await this.processQueue.clearForRef(
      ProcessType.COMMISSION_OPENING_CLOSE,
      id,
    );
  }

  private closeSettings(dto: UpsertCommissionOpeningDto) {
    return {
      slotCap: SLOT_END_MODES.includes(dto.endMode)
        ? (dto.slotCap ?? null)
        : null,
      closesAt:
        TIME_END_MODES.includes(dto.endMode) && dto.closesAt
          ? new Date(dto.closesAt)
          : null,
    };
  }

  private assertRules(
    dto: Omit<UpsertCommissionOpeningDto, 'scheduledAt'> & {
      scheduledAt?: string | null;
    },
    slotsTaken = 0,
  ): void {
    const problem = openingRulesProblem(dto, new Date(), slotsTaken);
    if (problem) throw new BadRequestException(problem);
  }

  private async assertNoActiveOpening(artistId: string): Promise<void> {
    const existing = await this.db.commissionOpening.findFirst({
      where: { artistId, status: { in: ACTIVE_STATUSES } },
    });
    if (existing) {
      throw new ConflictException(
        'You already have an active (open or scheduled) commission opening',
      );
    }
  }

  private async assertOwned(
    artistId: string,
    id: string,
  ): Promise<CommissionOpening> {
    const row = await this.db.commissionOpening.findUnique({ where: { id } });
    if (!row || row.artistId !== artistId) {
      throw new NotFoundException(`Commission opening ${id} not found`);
    }
    return row;
  }

  private slotsTaken(commissionOpeningId: string): Promise<number> {
    return this.db.commission.count({
      where: { commissionOpeningId, status: { in: SLOT_TAKEN_STATUSES } },
    });
  }

  private async toDto(row: CommissionOpening): Promise<CommissionOpeningDto> {
    const [slotsTaken, pendingCount] = await Promise.all([
      this.slotsTaken(row.id),
      this.db.commission.count({
        where: {
          commissionOpeningId: row.id,
          status: CommissionStatus.PENDING,
          purgedAt: null,
        },
      }),
    ]);
    return {
      id: row.id,
      artistId: row.artistId,
      status: row.status,
      endMode: row.endMode,
      scheduledAt: row.scheduledAt?.toISOString() ?? null,
      openedAt: row.openedAt?.toISOString() ?? null,
      closedAt: row.closedAt?.toISOString() ?? null,
      slotCap: row.slotCap,
      closesAt: row.closesAt?.toISOString() ?? null,
      closeReason: row.closeReason,
      declinedAtClose: row.declinedAtClose,
      slotsTaken,
      pendingCount,
      postTitle: row.postTitle,
      postBody: row.postBody as object | null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
