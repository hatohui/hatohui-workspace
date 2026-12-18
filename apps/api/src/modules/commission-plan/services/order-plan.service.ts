import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CommissionStatus,
  PaymentAmountMode,
  type CommissionPayment,
  type CommissionStage,
  type Prisma,
} from '@prisma/client';
import { Database } from '@/infra/db';
import { CommissionStagesService } from '@/modules/commission-stages/services/commission-stages.service';
import { DELIVERY_STAGE_KEY } from '@/modules/commission-stages/commission-stages.constants';
import {
  stageSlug,
  uniqueStageKey,
} from '@/modules/commission-stages/utils/stage-key';
import {
  PLAN_EDITABLE_STATUSES,
  PLAN_LIMITS,
  PLAN_STARTABLE_STATUSES,
} from '@/modules/commission-plan/commission-plan.constants';
import {
  OrderStageState,
  type AddOrderStageDto,
  type MarkPaymentPaidDto,
  type OrderPaymentDto,
  type OrderPlanDto,
  type OrderStageDto,
  type UpdateOrderStageDto,
} from '@/modules/commission-plan/dto/order-plan.dto';
import {
  derivePaymentStatus,
  resolveAmounts,
  spreadDue,
} from '@/modules/commission-plan/utils/payment-amounts';
import {
  finishStage,
  firstStage,
  moveToStage,
  skipStage,
  type StageMove,
} from '@/modules/commission-plan/utils/stage-moves';

type Tx = Prisma.TransactionClient;

interface OrderRef {
  id: string;
  artistId: string;
  status: CommissionStatus;
  currentStageId: string | null;
  detail: {
    commissionTypeId: string | null;
    currency: string;
    quote: number | null;
    estimateLow: number | null;
  } | null;
}

const orderSelect = {
  id: true,
  artistId: true,
  status: true,
  currentStageId: true,
  detail: {
    select: {
      commissionTypeId: true,
      currency: true,
      quote: true,
      estimateLow: true,
    },
  },
} satisfies Prisma.CommissionSelect;

/**
 * An order's own stages and payment steps. They are copied from the
 * artist's list when the quote goes out or work starts, and after that only
 * change on this order.
 */
@Injectable()
export class OrderPlanService {
  constructor(
    private readonly db: Database,
    private readonly stageLists: CommissionStagesService,
  ) {}

  async get(artistId: string, id: string): Promise<OrderPlanDto> {
    const order = await this.owned(artistId, id);
    return this.read(order);
  }

  /**
   * The plan as the client sees it: null until it exists, and without the
   * artist's private payment notes.
   */
  async forClient(commissionId: string): Promise<OrderPlanDto | null> {
    const order = await this.db.commission.findUnique({
      where: { id: commissionId },
      select: orderSelect,
    });
    if (!order) return null;
    const plan = await this.read(order);
    if (!plan.planned) return null;
    return {
      ...plan,
      payments: plan.payments.map((payment) => ({ ...payment, note: null })),
    };
  }

  /**
   * Copies the artist's stages and payment steps onto the order if it has
   * none yet, so the quote email and the order page show the same plan.
   */
  async ensurePlanned(artistId: string, id: string): Promise<void> {
    const order = await this.owned(artistId, id);
    await this.db.$transaction((tx) => this.snapshot(tx, order));
  }

  /** Puts the order to work on its first stage. */
  async start(
    artistId: string,
    id: string,
    changedById: string,
  ): Promise<OrderPlanDto> {
    const order = await this.owned(artistId, id);
    if (!PLAN_STARTABLE_STATUSES.includes(order.status)) {
      throw new BadRequestException('This order cannot start work');
    }
    if (order.status === CommissionStatus.IN_PROGRESS && order.currentStageId) {
      return this.read(order);
    }

    await this.db.$transaction(async (tx) => {
      await this.snapshot(tx, order);
      const stages = await tx.commissionStage.findMany({
        where: { commissionId: id },
      });
      const first = firstStage(stages);
      const now = new Date();
      if (first) {
        await tx.commissionStage.update({
          where: { id: first.id },
          data: { startedAt: first.startedAt ?? now, doneAt: null },
        });
      }
      await tx.commission.update({
        where: { id },
        data: {
          status: CommissionStatus.IN_PROGRESS,
          currentStageId: first?.id ?? null,
        },
      });
      if (order.status !== CommissionStatus.IN_PROGRESS) {
        await tx.commissionStatusHistory.create({
          data: {
            commissionId: id,
            fromStatus: order.status,
            toStatus: CommissionStatus.IN_PROGRESS,
            changedById,
          },
        });
      }
    });
    return this.get(artistId, id);
  }

  /** Marks the current stage done and starts the next one. */
  async finishCurrent(artistId: string, id: string): Promise<OrderPlanDto> {
    const order = await this.editable(artistId, id);
    if (!order.currentStageId) {
      throw new BadRequestException('No stage is being worked on');
    }
    const currentStageId = order.currentStageId;
    return this.move(order, (stages, now) =>
      finishStage(stages, currentStageId, now),
    );
  }

  /** Makes a stage the current one, to go back or jump ahead. */
  async moveTo(
    artistId: string,
    id: string,
    stageId: string,
  ): Promise<OrderPlanDto> {
    const order = await this.editable(artistId, id);
    if (order.status !== CommissionStatus.IN_PROGRESS) {
      throw new BadRequestException('Start work on this order first');
    }
    return this.move(order, (stages, now) => {
      try {
        return moveToStage(stages, stageId, now);
      } catch (error) {
        throw new BadRequestException((error as Error).message);
      }
    });
  }

  async updateStage(
    artistId: string,
    id: string,
    stageId: string,
    dto: UpdateOrderStageDto,
  ): Promise<OrderPlanDto> {
    const order = await this.editable(artistId, id);
    const stage = await this.stageOf(id, stageId);

    if (dto.label !== undefined) {
      await this.db.commissionStage.update({
        where: { id: stage.id },
        data: { label: dto.label.trim() },
      });
    }
    if (dto.skipped !== undefined && dto.skipped !== stage.skipped) {
      const skipped = dto.skipped;
      return this.move(order, (stages, now) => {
        // Skipping the current stage moves work on; bringing a stage back
        // leaves it not done, wherever it sits.
        const move = skipped
          ? skipStage(stages, stageId, order.currentStageId, now)
          : {
              changes: [{ id: stageId, doneAt: null }],
              currentStageId: order.currentStageId,
            };
        return { ...move, skipped: { id: stageId, skipped } };
      });
    }
    return this.read(order);
  }

  async addStage(
    artistId: string,
    id: string,
    dto: AddOrderStageDto,
  ): Promise<OrderPlanDto> {
    const order = await this.editable(artistId, id);
    const stages = await this.db.commissionStage.findMany({
      where: { commissionId: id },
      orderBy: { position: 'asc' },
    });
    if (stages.length >= PLAN_LIMITS.stages) {
      throw new BadRequestException(
        `An order can have at most ${PLAN_LIMITS.stages} stages`,
      );
    }
    const afterIndex = dto.afterStageId
      ? stages.findIndex((stage) => stage.id === dto.afterStageId)
      : -1;
    if (dto.afterStageId && afterIndex < 0) {
      throw new NotFoundException('Stage not found');
    }
    const label = dto.label.trim();
    const key = uniqueStageKey(
      stageSlug(label),
      new Set(stages.map((stage) => stage.key)),
    );

    const position = afterIndex + 1;
    await this.db.$transaction([
      ...stages.slice(position).map((stage, index) =>
        this.db.commissionStage.update({
          where: { id: stage.id },
          data: { position: position + index + 1 },
        }),
      ),
      this.db.commissionStage.create({
        data: { commissionId: id, key, label, position },
      }),
    ]);
    return this.read(order);
  }

  async markPaid(
    artistId: string,
    id: string,
    paymentId: string,
    dto: MarkPaymentPaidDto,
  ): Promise<OrderPlanDto> {
    const order = await this.editable(artistId, id);
    await this.paymentOf(id, paymentId);
    await this.db.commissionPayment.update({
      where: { id: paymentId },
      data: { paidAt: new Date(), note: dto.note?.trim() || null },
    });
    await this.syncPaymentStatus(this.db, id);
    return this.read(order);
  }

  async markUnpaid(
    artistId: string,
    id: string,
    paymentId: string,
  ): Promise<OrderPlanDto> {
    const order = await this.editable(artistId, id);
    await this.paymentOf(id, paymentId);
    await this.db.commissionPayment.update({
      where: { id: paymentId },
      data: { paidAt: null, note: null },
    });
    await this.syncPaymentStatus(this.db, id);
    return this.read(order);
  }

  /**
   * Steps follow a new quote. Before anything is paid, unpaid percent steps
   * take their share of the new price and fixed sums stay. Once a step is
   * paid, `spread` has the steps still due share what is left of the new
   * price (a new step before delivery takes it when nothing is left unpaid),
   * and `keep` leaves them as they were.
   */
  async followQuote(
    commissionId: string,
    quote: number,
    due: 'spread' | 'keep' = 'spread',
  ): Promise<void> {
    const payments = await this.db.commissionPayment.findMany({
      where: { commissionId },
      orderBy: { position: 'asc' },
    });
    if (payments.length === 0) return;

    if (payments.some((payment) => payment.paidAt !== null)) {
      if (due === 'keep') return;
      const { amounts, extra } = spreadDue(
        payments.map((payment) => ({
          amount: payment.amount,
          paid: payment.paidAt !== null,
        })),
        quote,
      );
      await this.db.$transaction(async (tx) => {
        for (const [index, payment] of payments.entries()) {
          if (payment.paidAt !== null || payment.amount === amounts[index]) {
            continue;
          }
          await tx.commissionPayment.update({
            where: { id: payment.id },
            data: { amount: amounts[index] },
          });
        }
        if (extra > 0) {
          await tx.commissionPayment.create({
            data: {
              commissionId,
              stageKey: DELIVERY_STAGE_KEY,
              stageId: null,
              mode: PaymentAmountMode.FIXED,
              value: extra,
              amount: extra,
              position: (payments.at(-1)?.position ?? -1) + 1,
            },
          });
          await this.syncPaymentStatus(tx, commissionId);
        }
      });
      return;
    }

    const amounts = resolveAmounts(payments, quote);
    await this.db.$transaction(
      payments
        .map((payment, index) => ({ payment, amount: amounts[index] }))
        .filter(
          ({ payment, amount }) =>
            payment.mode === PaymentAmountMode.PERCENT &&
            payment.amount !== amount,
        )
        .map(({ payment, amount }) =>
          this.db.commissionPayment.update({
            where: { id: payment.id },
            data: { amount },
          }),
        ),
    );
  }

  /** Delivery finishes every stage that is left. */
  async finishAll(commissionId: string): Promise<void> {
    const now = new Date();
    await this.db.$transaction([
      this.db.commissionStage.updateMany({
        where: { commissionId, skipped: false, doneAt: null },
        data: { doneAt: now },
      }),
      this.db.commissionStage.updateMany({
        where: { commissionId, skipped: false, startedAt: null },
        data: { startedAt: now },
      }),
      this.db.commission.update({
        where: { id: commissionId },
        data: { currentStageId: null },
      }),
    ]);
  }

  private async snapshot(tx: Tx, order: OrderRef): Promise<void> {
    const existing = await tx.commissionStage.count({
      where: { commissionId: order.id },
    });
    if (existing > 0) return;

    const list = await this.stageLists.getPlan(
      order.artistId,
      order.detail?.commissionTypeId ?? null,
    );
    const active = list.stages.filter((stage) => stage.active);
    const stages = active.length > 0 ? active : list.stages;
    if (stages.length === 0) return;

    const created = await tx.commissionStage.createManyAndReturn({
      data: stages.map((stage, position) => ({
        commissionId: order.id,
        key: stage.key,
        label: stage.label,
        days: stage.days,
        position,
      })),
    });
    const idByKey = new Map(created.map((stage) => [stage.key, stage.id]));

    // A step on a stage left out of this order is due at the next stage
    // that made it in, or before delivery.
    const dueKeyOf = (stageKey: string): string => {
      if (idByKey.has(stageKey)) return stageKey;
      const from = list.stages.findIndex((stage) => stage.key === stageKey);
      if (from < 0) return DELIVERY_STAGE_KEY;
      const next = list.stages
        .slice(from + 1)
        .find((stage) => idByKey.has(stage.key));
      return next?.key ?? DELIVERY_STAGE_KEY;
    };

    const base = order.detail?.quote ?? order.detail?.estimateLow ?? 0;
    const rules = list.payments.map((step) => ({
      mode: step.mode,
      value: step.amount,
    }));
    const amounts = resolveAmounts(rules, base);
    await tx.commissionPayment.createMany({
      data: list.payments.map((step, position) => {
        const stageKey = dueKeyOf(step.stageKey);
        return {
          commissionId: order.id,
          stageKey,
          stageId: idByKey.get(stageKey) ?? null,
          mode: step.mode,
          value: step.amount,
          amount: amounts[position],
          position,
        };
      }),
    });
    await this.syncPaymentStatus(tx, order.id);
  }

  private async move(
    order: OrderRef,
    plan: (
      stages: CommissionStage[],
      now: Date,
    ) => StageMove & { skipped?: { id: string; skipped: boolean } },
  ): Promise<OrderPlanDto> {
    await this.db.$transaction(async (tx) => {
      const stages = await tx.commissionStage.findMany({
        where: { commissionId: order.id },
      });
      const move = plan(stages, new Date());
      if (move.skipped) {
        await tx.commissionStage.update({
          where: { id: move.skipped.id },
          data: { skipped: move.skipped.skipped },
        });
      }
      for (const change of move.changes) {
        const { id, ...data } = change;
        if (Object.keys(data).length === 0) continue;
        await tx.commissionStage.update({ where: { id }, data });
      }
      await tx.commission.update({
        where: { id: order.id },
        data: { currentStageId: move.currentStageId },
      });
    });
    return this.get(order.artistId, order.id);
  }

  private async syncPaymentStatus(tx: Tx, commissionId: string) {
    const payments = await tx.commissionPayment.findMany({
      where: { commissionId },
      select: { paidAt: true },
    });
    const status = derivePaymentStatus(payments);
    if (!status) return;
    await tx.commissionDetail.updateMany({
      where: { commissionId },
      data: { paymentStatus: status },
    });
  }

  private async read(order: OrderRef): Promise<OrderPlanDto> {
    const [stages, payments, fresh] = await Promise.all([
      this.db.commissionStage.findMany({
        where: { commissionId: order.id },
        orderBy: { position: 'asc' },
      }),
      this.db.commissionPayment.findMany({
        where: { commissionId: order.id },
        orderBy: { position: 'asc' },
      }),
      this.db.commission.findUnique({
        where: { id: order.id },
        select: { currentStageId: true },
      }),
    ]);
    return toPlanDto(order, fresh?.currentStageId ?? null, stages, payments);
  }

  private async owned(artistId: string, id: string): Promise<OrderRef> {
    const order = await this.db.commission.findFirst({
      where: { id, artistId },
      select: orderSelect,
    });
    if (!order) throw new NotFoundException('Commission not found');
    return order;
  }

  private async editable(artistId: string, id: string): Promise<OrderRef> {
    const order = await this.owned(artistId, id);
    if (!PLAN_EDITABLE_STATUSES.includes(order.status)) {
      throw new BadRequestException('This order is closed');
    }
    return order;
  }

  private async stageOf(
    commissionId: string,
    stageId: string,
  ): Promise<CommissionStage> {
    const stage = await this.db.commissionStage.findFirst({
      where: { id: stageId, commissionId },
    });
    if (!stage) throw new NotFoundException('Stage not found');
    return stage;
  }

  private async paymentOf(
    commissionId: string,
    paymentId: string,
  ): Promise<CommissionPayment> {
    const payment = await this.db.commissionPayment.findFirst({
      where: { id: paymentId, commissionId },
    });
    if (!payment) throw new NotFoundException('Payment step not found');
    return payment;
  }
}

function stateOf(
  stage: CommissionStage,
  currentStageId: string | null,
): OrderStageState {
  if (stage.skipped) return OrderStageState.SKIPPED;
  if (stage.id === currentStageId) return OrderStageState.CURRENT;
  if (stage.doneAt) return OrderStageState.DONE;
  return OrderStageState.NEXT;
}

export function toPlanDto(
  order: Pick<OrderRef, 'id' | 'detail'>,
  currentStageId: string | null,
  stages: CommissionStage[],
  payments: CommissionPayment[],
): OrderPlanDto {
  const allDone =
    stages.length > 0 &&
    currentStageId === null &&
    stages.every((stage) => stage.skipped || stage.doneAt !== null);
  const stageById = new Map(stages.map((stage) => [stage.id, stage]));

  const stageDtos = stages.map((stage): OrderStageDto => ({
    id: stage.id,
    key: stage.key,
    label: stage.label,
    days: stage.days,
    position: stage.position,
    startedAt: stage.startedAt?.toISOString() ?? null,
    doneAt: stage.doneAt?.toISOString() ?? null,
    state: stateOf(stage, currentStageId),
  }));

  const paymentDtos = payments.map((payment): OrderPaymentDto => {
    const stage = payment.stageId ? stageById.get(payment.stageId) : undefined;
    return {
      id: payment.id,
      label: payment.label,
      stageId: stage?.id ?? null,
      stageLabel: stage?.label ?? null,
      mode: payment.mode,
      value: payment.value,
      amount: payment.amount,
      paidAt: payment.paidAt?.toISOString() ?? null,
      note: payment.note,
      isDue: stage
        ? stage.startedAt !== null || stage.doneAt !== null
        : allDone,
    };
  });

  return {
    commissionId: order.id,
    planned: stages.length > 0,
    currency: order.detail?.currency ?? 'USD',
    currentStageId,
    allDone,
    total: payments.reduce((sum, payment) => sum + payment.amount, 0),
    paid: payments
      .filter((payment) => payment.paidAt !== null)
      .reduce((sum, payment) => sum + payment.amount, 0),
    paymentStatus: derivePaymentStatus(payments),
    stages: stageDtos,
    payments: paymentDtos,
  };
}
