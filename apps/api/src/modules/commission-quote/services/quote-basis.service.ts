import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { Database } from '@/infra/db';
import { CommissionStagesService } from '@/modules/commission-stages/services/commission-stages.service';
import type { OrderAnswerDto } from '@/modules/order-forms/dto/order-form.dto';
import {
  DEFAULT_STAGE_DAYS,
  QUEUE_AHEAD_STATUSES,
} from '@/modules/commission-quote/commission-quote.constants';
import type {
  QuotePlanDto,
  QuoteTimingDto,
} from '@/modules/commission-quote/dto/quote-review.dto';
import {
  addWorkingDays,
  isoDay,
  quoteBreakdown,
} from '@/modules/commission-quote/utils/quote-breakdown';

export const quoteOrderInclude = {
  client: true,
  detail: { include: { commissionType: true } },
  stages: { orderBy: { position: 'asc' } },
  payments: { orderBy: { position: 'asc' } },
} satisfies Prisma.CommissionInclude;

export type QuoteOrder = Prisma.CommissionGetPayload<{
  include: typeof quoteOrderInclude;
}>;

export interface QuoteBasis {
  fromPrices: QuotePlanDto;
  timing: QuoteTimingDto;
  answers: OrderAnswerDto[];
  typeLabel: string;
}

/**
 * What a quote starts from without AI: the form estimate and its lines,
 * the artist's stages and payment steps, and a finish date from the queue.
 */
@Injectable()
export class QuoteBasisService {
  constructor(
    private readonly db: Database,
    private readonly stageLists: CommissionStagesService,
  ) {}

  async build(order: QuoteOrder, today = new Date()): Promise<QuoteBasis> {
    const detail = order.detail;
    const typeLabel = detail?.commissionType?.label ?? '';
    const answers = (detail?.answers ?? []) as unknown as OrderAnswerDto[];
    const estimate = detail?.estimateLow ?? detail?.quote ?? 0;

    const list = await this.stageLists.getPlan(
      order.artistId,
      detail?.commissionTypeId ?? null,
    );
    const active = list.stages.filter((stage) => stage.active);
    const stages = (active.length > 0 ? active : list.stages).map(
      ({ key, label, days }) => ({ key, label, days }),
    );
    const listDays = sumDays(stages);
    const queueDays = await this.queueDays(order, listDays);
    const asked = detail?.deadline ? isoDay(detail.deadline) : null;
    const suggested = isoDay(addWorkingDays(today, queueDays + listDays));

    return {
      typeLabel,
      answers,
      timing: { queueDays, workDays: listDays, suggested, asked },
      fromPrices: {
        quote: estimate,
        breakdown: quoteBreakdown(answers, estimate, typeLabel),
        stages,
        payments: list.payments.map((step) => ({
          label: null,
          stageKey: step.stageKey,
          mode: step.mode,
          value: step.amount,
        })),
        deadline: asked ?? suggested,
        message: null,
      },
    };
  }

  /** What the client was last sent, read back from the order. */
  sent(order: QuoteOrder): QuotePlanDto | null {
    const detail = order.detail;
    if (!detail?.quoteSentAt || detail.quote == null) return null;
    return {
      quote: detail.quote,
      breakdown: [],
      stages: order.stages.map(({ key, label, days }) => ({
        key,
        label,
        days,
      })),
      payments: order.payments.map((payment) => ({
        label: payment.label,
        stageKey: payment.stageKey,
        mode: payment.mode,
        value: payment.value,
      })),
      deadline: detail.deadline ? isoDay(detail.deadline) : null,
      message: null,
    };
  }

  /** Working days left on the artist's other taken orders. */
  private async queueDays(order: QuoteOrder, listDays: number) {
    const ahead = await this.db.commission.findMany({
      where: {
        artistId: order.artistId,
        id: { not: order.id },
        purgedAt: null,
        status: { in: [...QUEUE_AHEAD_STATUSES] },
        detail: { deliveredAt: null },
      },
      select: {
        stages: { select: { days: true, doneAt: true, skipped: true } },
      },
    });
    return ahead.reduce((sum, other) => {
      if (other.stages.length === 0) return sum + listDays;
      return (
        sum +
        sumDays(other.stages.filter((stage) => !stage.doneAt && !stage.skipped))
      );
    }, 0);
  }
}

function sumDays(stages: { days: number | null }[]): number {
  return stages.reduce(
    (sum, stage) => sum + (stage.days ?? DEFAULT_STAGE_DAYS),
    0,
  );
}
