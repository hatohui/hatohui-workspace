import { PaymentAmountMode } from '@prisma/client';
import { DELIVERY_STAGE_KEY } from '@/modules/commission-stages/commission-stages.constants';
import {
  stageSlug,
  uniqueStageKey,
} from '@/modules/commission-stages/utils/stage-key';
import { QUOTE_LIMITS } from '@/modules/commission-quote/commission-quote.constants';
import type {
  QuoteLineDto,
  QuotePaymentDto,
  QuotePlanDto,
  QuoteStageDto,
} from '@/modules/commission-quote/dto/quote-review.dto';
import { addWorkingDays, isoDay } from './quote-breakdown';

/** Why a quote can't be sent as it is, or null. */
export function quotePlanProblem(plan: {
  stages: QuoteStageDto[];
  payments: QuotePaymentDto[];
}): string | null {
  const keys = new Set<string>();
  for (const stage of plan.stages) {
    if (stage.key === DELIVERY_STAGE_KEY) return 'A stage cannot be delivery';
    if (keys.has(stage.key)) return 'Two stages share a key';
    keys.add(stage.key);
  }
  let percent = 0;
  for (const payment of plan.payments) {
    if (payment.stageKey !== DELIVERY_STAGE_KEY && !keys.has(payment.stageKey))
      return 'A payment step is due at a stage that is not in the quote';
    if (payment.mode === PaymentAmountMode.PERCENT) {
      if (payment.value > 100) return 'A payment step is over 100%';
      percent += payment.value;
    }
  }
  if (percent > 100) return 'Payment steps add up to more than 100%';
  return null;
}

/**
 * Due at the stage it was set for, else the next one still in the quote,
 * else before delivery.
 */
export function dueKeyIn(
  stageKey: string,
  order: string[],
  kept: Set<string>,
): string {
  if (kept.has(stageKey)) return stageKey;
  const from = order.indexOf(stageKey);
  if (from < 0) return DELIVERY_STAGE_KEY;
  return (
    order.slice(from + 1).find((key) => kept.has(key)) ?? DELIVERY_STAGE_KEY
  );
}

interface RawDraft {
  quote?: unknown;
  breakdown?: unknown;
  stages?: unknown;
  finishInWorkingDays?: unknown;
  message?: unknown;
}

const text = (value: unknown, max: number): string | null =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;
const whole = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.round(value)
    : null;

/**
 * Turns the AI's answer into a quote the artist can edit. Payment steps
 * always come from the artist's own policy. The price never drops below the
 * form estimate unless a line in the breakdown says why.
 */
export function cleanOrderDraft(
  raw: RawDraft,
  base: QuotePlanDto,
  today: Date,
  queueDays: number,
): QuotePlanDto | null {
  const quote = whole(raw.quote);
  if (quote === null || quote < 0) return null;

  const breakdown: QuoteLineDto[] = (
    Array.isArray(raw.breakdown) ? raw.breakdown : []
  )
    .slice(0, QUOTE_LIMITS.breakdown)
    .map((line: { label?: unknown; amount?: unknown }) => ({
      label: text(line?.label, QUOTE_LIMITS.reason),
      amount: whole(line?.amount),
    }))
    .filter(
      (line): line is QuoteLineDto =>
        line.label !== null && line.amount !== null,
    );
  const explainsCut = breakdown.some((line) => line.amount < 0);
  const price = quote < base.quote && !explainsCut ? base.quote : quote;

  // Stages keep the artist's keys where the label matches one of theirs.
  const byLabel = new Map(
    base.stages.map((stage) => [stage.label.toLocaleLowerCase(), stage]),
  );
  const taken = new Set<string>();
  const stages: QuoteStageDto[] = (Array.isArray(raw.stages) ? raw.stages : [])
    .slice(0, QUOTE_LIMITS.stages)
    .map((stage: { label?: unknown; days?: unknown }) => {
      const label = text(stage?.label, QUOTE_LIMITS.label);
      if (!label) return null;
      const days = whole(stage?.days);
      const known = byLabel.get(label.toLocaleLowerCase());
      const key =
        known && !taken.has(known.key)
          ? (taken.add(known.key), known.key)
          : uniqueStageKey(stageSlug(label), taken);
      return {
        key,
        label,
        days:
          days !== null && days >= 0 && days <= 365
            ? days
            : (known?.days ?? null),
      };
    })
    .filter((stage): stage is QuoteStageDto => stage !== null);
  const finalStages = stages.length > 0 ? stages : base.stages;

  const kept = new Set(finalStages.map((stage) => stage.key));
  const order = base.stages.map((stage) => stage.key);
  const payments = base.payments.map((payment) => ({
    ...payment,
    stageKey: dueKeyIn(payment.stageKey, order, kept),
  }));

  const days = whole(raw.finishInWorkingDays);
  const deadline =
    days !== null && days > 0 && days <= QUOTE_LIMITS.days
      ? isoDay(addWorkingDays(today, days))
      : (base.deadline ??
        isoDay(
          addWorkingDays(
            today,
            queueDays + finalStages.reduce((sum, s) => sum + (s.days ?? 0), 0),
          ),
        ));

  return {
    quote: price,
    breakdown:
      breakdown.length > 0 && price === quote ? breakdown : base.breakdown,
    stages: finalStages,
    payments,
    deadline,
    message: text(raw.message, QUOTE_LIMITS.message),
  };
}
