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

/** NOT_YET until a step is paid, FULL once every step is; null with no steps. */
export function derivePaymentStatus(
  payments: { paidAt: Date | null }[],
): PaymentStatus | null {
  if (payments.length === 0) return null;
  const paid = payments.filter((payment) => payment.paidAt !== null).length;
  if (paid === 0) return PaymentStatus.NOT_YET;
  return paid === payments.length ? PaymentStatus.FULL : PaymentStatus.PARTIAL;
}
