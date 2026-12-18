import { PaymentAmountMode, PaymentStatus } from '@prisma/client';

export interface AmountRule {
  mode: PaymentAmountMode;
  value: number;
}

/**
 * Turns payment rules into sums for a quote. Percent steps round down and
 * the last percent step takes what rounding left, so 50% + 50% of 155 is
 * 77 + 78 and the percents always add up to the same share of the quote.
 */
export function resolveAmounts(rules: AmountRule[], base: number): number[] {
  const amounts = rules.map((rule) =>
    rule.mode === PaymentAmountMode.PERCENT
      ? Math.floor((base * rule.value) / 100)
      : rule.value,
  );
  const percentIndexes = rules
    .map((rule, index) =>
      rule.mode === PaymentAmountMode.PERCENT ? index : -1,
    )
    .filter((index) => index >= 0);
  const last = percentIndexes.at(-1);
  if (last === undefined) return amounts;

  const percentTotal = percentIndexes.reduce(
    (sum, index) => sum + rules[index].value,
    0,
  );
  const target = Math.round((base * percentTotal) / 100);
  const resolved = percentIndexes.reduce(
    (sum, index) => sum + amounts[index],
    0,
  );
  amounts[last] += target - resolved;
  return amounts;
}

export interface DueStep {
  amount: number;
  paid: boolean;
}

/**
 * After some steps are paid and the price changes, the steps still due share
 * what is left of the new price, each keeping its share of what was due
 * before. Paid steps never change. With nothing left unpaid, the rest comes
 * back as `extra` for a new step.
 */
export function spreadDue(
  steps: DueStep[],
  quote: number,
): { amounts: number[]; extra: number } {
  const paid = steps
    .filter((step) => step.paid)
    .reduce((sum, step) => sum + step.amount, 0);
  const rest = Math.max(0, quote - paid);
  const amounts = steps.map((step) => step.amount);
  const due = steps
    .map((step, index) => (step.paid ? -1 : index))
    .filter((index) => index >= 0);
  const last = due.at(-1);
  if (last === undefined) return { amounts, extra: rest };

  const before = due.reduce((sum, index) => sum + steps[index].amount, 0);
  for (const index of due) {
    amounts[index] =
      before > 0
        ? Math.floor((rest * steps[index].amount) / before)
        : Math.floor(rest / due.length);
  }
  const spread = due.reduce((sum, index) => sum + amounts[index], 0);
  amounts[last] += rest - spread;
  return { amounts, extra: 0 };
}

/** NOT_YET until a step is paid, FULL once every step is; null with no steps. */
export function derivePaymentStatus(
  payments: { paidAt: Date | null }[],
): PaymentStatus | null {
  if (payments.length === 0) return null;
  const paid = payments.filter((payment) => payment.paidAt !== null).length;
  if (paid === 0) return PaymentStatus.NOT_YET;
  return paid === payments.length ? PaymentStatus.FULL : PaymentStatus.PARTIAL;
}
