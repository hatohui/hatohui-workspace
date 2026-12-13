import type {
  QuotePaymentDto,
  QuotePlanDto,
  SendQuotePlanDto,
} from '@hatohui/models';
import { newPaymentId, newStageKey } from '@/lib/stage-plan';

/** Statuses where the order has been accepted but work hasn't started. */
export const QUOTABLE_STATUSES = new Set([
  'ACCEPTED',
  'NOT_YET_STARTED',
  'QUEUED',
]);

export const DELIVERY_KEY = 'delivery';

export const QUOTE_FORM_LIMITS = {
  stages: 20,
  payments: 10,
  label: 60,
  message: 2000,
  note: 1000,
} as const;

/** How often the screen looks again while a draft is being written. */
export const DRAFT_POLL_MS = 3000;

export interface QuoteFormStage {
  key: string;
  label: string;
  days: number | null;
}

export interface QuoteFormPayment {
  id: string;
  label: string;
  stageKey: string;
  mode: QuotePaymentDto['mode'];
  /** Percent, or a sum in the smallest unit; null while the box is empty. */
  value: number | null;
}

export interface QuoteForm {
  quote: number | null;
  stages: QuoteFormStage[];
  payments: QuoteFormPayment[];
  /** YYYY-MM-DD, or empty. */
  deadline: string;
  message: string;
  note: string;
}

export function formFromPlan(plan: QuotePlanDto): QuoteForm {
  return {
    quote: plan.quote,
    stages: plan.stages.map((stage) => ({ ...stage })),
    payments: plan.payments.map((payment) => ({
      id: newPaymentId(),
      label: payment.label ?? '',
      stageKey: payment.stageKey,
      mode: payment.mode,
      value: payment.value,
    })),
    deadline: plan.deadline ?? '',
    message: plan.message ?? '',
    note: '',
  };
}

export function newStage(label = ''): QuoteFormStage {
  return { key: newStageKey(), label, days: null };
}

/**
 * The sum of each payment step, the way the server works it out: percent
 * steps round down and the last one takes what rounding left.
 */
export function paymentAmounts(
  payments: QuoteFormPayment[],
  quote: number,
): number[] {
  const amounts = payments.map((payment) =>
    payment.mode === 'PERCENT'
      ? Math.floor((quote * (payment.value ?? 0)) / 100)
      : (payment.value ?? 0),
  );
  const percents = payments
    .map((payment, index) => (payment.mode === 'PERCENT' ? index : -1))
    .filter((index) => index >= 0);
  const last = percents.at(-1);
  if (last === undefined) return amounts;
  const percentTotal = percents.reduce(
    (sum, index) => sum + (payments[index].value ?? 0),
    0,
  );
  const target = Math.round((quote * percentTotal) / 100);
  const resolved = percents.reduce((sum, index) => sum + amounts[index], 0);
  amounts[last] += target - resolved;
  return amounts;
}

export type QuoteProblem =
  'price' | 'stageName' | 'paymentValue' | 'paymentPercent' | 'note';

/** What has to be fixed before the quote can go out, if anything. */
export function quoteProblems(form: QuoteForm, needsNote: boolean) {
  const problems = new Set<QuoteProblem>();
  if (form.quote == null) problems.add('price');
  if (form.stages.some((stage) => !stage.label.trim()))
    problems.add('stageName');
  if (form.payments.some((payment) => !payment.value))
    problems.add('paymentValue');
  const percent = form.payments
    .filter((payment) => payment.mode === 'PERCENT')
    .reduce((sum, payment) => sum + (payment.value ?? 0), 0);
  if (percent > 100) problems.add('paymentPercent');
  if (needsNote && !form.note.trim()) problems.add('note');
  return problems;
}

/** A step stays due where it was set, else at the next stage still listed. */
export function keepDueStage(
  stageKey: string,
  before: QuoteFormStage[],
  after: QuoteFormStage[],
): string {
  if (stageKey === DELIVERY_KEY) return stageKey;
  const kept = new Set(after.map((stage) => stage.key));
  if (kept.has(stageKey)) return stageKey;
  const from = before.findIndex((stage) => stage.key === stageKey);
  return (
    before.slice(from + 1).find((stage) => kept.has(stage.key))?.key ??
    DELIVERY_KEY
  );
}

export function toSendDto(
  form: QuoteForm,
  withNote: boolean,
): SendQuotePlanDto {
  return {
    quote: form.quote ?? 0,
    stages: form.stages.map((stage) => ({
      key: stage.key,
      label: stage.label.trim(),
      days: stage.days,
    })),
    payments: form.payments.map((payment) => ({
      label: payment.label.trim() || null,
      stageKey: payment.stageKey,
      mode: payment.mode,
      value: payment.value ?? 0,
    })),
    deadline: form.deadline || null,
    message: form.message.trim() || null,
    note: withNote ? form.note.trim() || null : null,
  };
}

/** A YYYY-MM-DD day in the reader's language, without shifting a day. */
export function formatDay(day: string, language: string, withYear = true) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(language, {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

/** Today as YYYY-MM-DD, in the reader's own time zone. */
export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
