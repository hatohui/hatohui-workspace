import {
  PaymentAmountMode,
  type SaveStagePlanDto,
  type StagePlanDto,
} from '@hatohui/models';

/** Payment steps due before the final files point at this key. */
export const DELIVERY_KEY = 'delivery';

export const STAGE_PLAN_LIMITS = {
  stages: 20,
  payments: 10,
  label: 60,
  description: 200,
  days: 365,
  percent: 100,
} as const;

export interface EditorStage {
  key: string;
  label: string;
  description: string;
  days: number | null;
  active: boolean;
}

export interface EditorPayment {
  /** Local id; the server keeps payment steps by position */
  id: string;
  stageKey: string;
  mode: PaymentAmountMode;
  amount: number;
}

export interface StagePlanDoc {
  stages: EditorStage[];
  payments: EditorPayment[];
}

/** How the payment steps add up, for the panel and for publishing. */
export type PaymentCheck =
  | { kind: 'none' }
  | { kind: 'ok' }
  | { kind: 'short'; percent: number }
  | { kind: 'over'; percent: number }
  | { kind: 'fixed'; percent: number };

const randomId = () => Math.random().toString(36).slice(2, 8);

export const newStageKey = () => `stage-${randomId()}`;
export const newPaymentId = () => `pay-${randomId()}`;

export function toStagePlanDoc(plan: StagePlanDto): StagePlanDoc {
  return {
    stages: plan.stages.map((stage) => ({
      key: stage.key,
      label: stage.label,
      description: stage.description ?? '',
      days: stage.days ?? null,
      active: stage.active,
    })),
    payments: plan.payments.map((step) => ({
      id: newPaymentId(),
      stageKey: step.stageKey,
      mode: step.mode,
      amount: step.amount,
    })),
  };
}

export function toSaveStagePlan(doc: StagePlanDoc): SaveStagePlanDto {
  return {
    stages: doc.stages.map((stage) => ({
      key: stage.key,
      label: stage.label.trim(),
      description: stage.description.trim() || null,
      days: stage.days,
      active: stage.active,
    })),
    payments: doc.payments.map(({ stageKey, mode, amount }) => ({
      stageKey,
      mode,
      amount,
    })),
  };
}

/** A list the server would refuse is held back until it is fixed. */
export const canSaveStagePlan = (doc: StagePlanDoc) =>
  doc.stages.every((stage) => stage.label.trim().length > 0) &&
  doc.payments.every((step) => step.amount > 0);

export function checkPayments(doc: StagePlanDoc): PaymentCheck {
  if (doc.payments.length === 0) return { kind: 'none' };
  const percent = doc.payments
    .filter((step) => step.mode === PaymentAmountMode.PERCENT)
    .reduce((sum, step) => sum + step.amount, 0);
  const hasFixed = doc.payments.some(
    (step) => step.mode === PaymentAmountMode.FIXED,
  );
  // With fixed sums the share of the quote depends on the quote itself.
  if (hasFixed)
    return percent > STAGE_PLAN_LIMITS.percent
      ? { kind: 'over', percent }
      : { kind: 'fixed', percent };
  if (percent === STAGE_PLAN_LIMITS.percent) return { kind: 'ok' };
  return percent < STAGE_PLAN_LIMITS.percent
    ? { kind: 'short', percent }
    : { kind: 'over', percent };
}

export const blocksPublishing = (check: PaymentCheck) =>
  check.kind === 'short' || check.kind === 'over';

/** Steps due at a stage, in the order the panel lists them. */
export const paymentsAt = (doc: StagePlanDoc, stageKey: string) =>
  doc.payments.filter((step) => step.stageKey === stageKey);

/** Payment steps follow the stage order, with delivery last. */
export function sortPayments(doc: StagePlanDoc): EditorPayment[] {
  const order = new Map(doc.stages.map((stage, index) => [stage.key, index]));
  const rank = (key: string) =>
    key === DELIVERY_KEY ? doc.stages.length : (order.get(key) ?? 0);
  return [...doc.payments].sort((a, b) => rank(a.stageKey) - rank(b.stageKey));
}
