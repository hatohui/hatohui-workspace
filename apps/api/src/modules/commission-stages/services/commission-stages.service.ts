import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CommissionStatus, PaymentAmountMode } from '@prisma/client';
import { Database } from '@/infra/db';
import {
  STARTER_PAYMENTS,
  STARTER_STAGES,
  TIMING_LIMITS,
} from '@/modules/commission-stages/commission-stages.constants';
import type {
  PaymentStepDto,
  SaveStagePlanDto,
  StageDto,
  StagePlanDto,
  StageTimingsDto,
} from '@/modules/commission-stages/dto/stage-plan.dto';
import { medianStageDays } from '@/modules/commission-stages/utils/stage-timings';
import { stagePlanProblem } from '@/modules/commission-stages/utils/validate-stage-plan';

const STARTER: Pick<StagePlanDto, 'stages' | 'payments'> = {
  stages: STARTER_STAGES.map((stage) => ({ ...stage, active: true })),
  payments: STARTER_PAYMENTS.map((step) => ({
    ...step,
    mode: PaymentAmountMode.PERCENT,
  })),
};

@Injectable()
export class CommissionStagesService {
  constructor(private readonly db: Database) {}

  /** The list a type follows: its own, else the shared one, else the starter. */
  async getPlan(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<StagePlanDto> {
    await this.assertType(commissionTypeId);
    const [own, shared, sharedTypeIds] = await Promise.all([
      commissionTypeId ? this.readList(artistId, commissionTypeId) : null,
      this.readList(artistId, null),
      this.sharedTypeIds(artistId),
    ]);
    const list = own ?? shared;
    return {
      commissionTypeId,
      ownList: own !== null,
      isStarter: list === null,
      ...(list ?? STARTER),
      sharedTypeIds,
    };
  }

  /**
   * How long each stage of the list really took on recent finished orders,
   * next to the days the artist set. Read only.
   */
  async getTimings(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<StageTimingsDto> {
    const plan = await this.getPlan(artistId, commissionTypeId);
    const where = {
      artistId,
      status: CommissionStatus.COMPLETED,
      ...(commissionTypeId ? { detail: { commissionTypeId } } : {}),
    };
    const finishedOrders = await this.db.commission.count({ where });
    const base = {
      finishedOrders,
      minimumOrders: TIMING_LIMITS.minimum,
      lookedAt: Math.min(finishedOrders, TIMING_LIMITS.orders),
    };
    if (finishedOrders < TIMING_LIMITS.minimum) return { ...base, stages: [] };

    const orders = await this.db.commission.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: TIMING_LIMITS.orders,
      select: {
        stages: {
          select: { key: true, startedAt: true, doneAt: true, skipped: true },
        },
      },
    });
    const timed = medianStageDays(orders.map((order) => order.stages));
    return {
      ...base,
      stages: plan.stages
        .filter((stage) => stage.active)
        .map((stage) => ({
          key: stage.key,
          label: stage.label,
          setDays: stage.days,
          actualDays: timed.get(stage.key)?.days ?? null,
          orders: timed.get(stage.key)?.orders ?? 0,
        })),
    };
  }

  /** Replaces the whole list. For a type, this makes it the type's own. */
  async savePlan(
    artistId: string,
    commissionTypeId: string | null,
    plan: SaveStagePlanDto,
  ): Promise<StagePlanDto> {
    await this.assertType(commissionTypeId);
    const problem = stagePlanProblem(plan);
    if (problem) throw new BadRequestException(problem);

    const where = { artistId, commissionTypeId };
    await this.db.$transaction([
      this.db.artistStage.deleteMany({ where }),
      this.db.paymentPolicyStep.deleteMany({ where }),
      this.db.artistStage.createMany({
        data: plan.stages.map((stage, position) => ({
          ...where,
          key: stage.key,
          label: stage.label.trim(),
          description: stage.description?.trim() || null,
          days: stage.days ?? null,
          active: stage.active,
          position,
        })),
      }),
      this.db.paymentPolicyStep.createMany({
        data: plan.payments.map((step, position) => ({
          ...where,
          stageKey: step.stageKey,
          mode: step.mode,
          amount: step.amount,
          position,
        })),
      }),
    ]);
    return this.getPlan(artistId, commissionTypeId);
  }

  /** Drops a type's own list so it follows the shared one again. */
  async useShared(artistId: string, commissionTypeId: string): Promise<void> {
    await this.assertType(commissionTypeId);
    const where = { artistId, commissionTypeId };
    await this.db.$transaction([
      this.db.artistStage.deleteMany({ where }),
      this.db.paymentPolicyStep.deleteMany({ where }),
    ]);
  }

  private async readList(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<Pick<StagePlanDto, 'stages' | 'payments'> | null> {
    const where = { artistId, commissionTypeId };
    const [stages, payments] = await Promise.all([
      this.db.artistStage.findMany({ where, orderBy: { position: 'asc' } }),
      this.db.paymentPolicyStep.findMany({
        where,
        orderBy: { position: 'asc' },
      }),
    ]);
    if (stages.length === 0 && payments.length === 0) return null;
    return {
      stages: stages.map((stage): StageDto => ({
        key: stage.key,
        label: stage.label,
        description: stage.description,
        days: stage.days,
        active: stage.active,
      })),
      payments: payments.map((step): PaymentStepDto => ({
        stageKey: step.stageKey,
        mode: step.mode,
        amount: step.amount,
      })),
    };
  }

  private async sharedTypeIds(artistId: string): Promise<string[]> {
    const [enabled, own] = await Promise.all([
      this.db.artistCommissionType.findMany({
        where: { artistId, active: true },
        select: { commissionTypeId: true },
      }),
      this.db.artistStage.findMany({
        where: { artistId, commissionTypeId: { not: null } },
        distinct: ['commissionTypeId'],
        select: { commissionTypeId: true },
      }),
    ]);
    const withOwn = new Set(own.map((row) => row.commissionTypeId));
    return enabled
      .map((row) => row.commissionTypeId)
      .filter((id) => !withOwn.has(id));
  }

  private async assertType(commissionTypeId: string | null): Promise<void> {
    if (!commissionTypeId) return;
    const type = await this.db.commissionType.findUnique({
      where: { id: commissionTypeId },
      select: { id: true },
    });
    if (!type) throw new NotFoundException('Commission type not found');
  }
}
