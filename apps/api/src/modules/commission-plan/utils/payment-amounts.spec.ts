import { PaymentAmountMode } from '@prisma/client';
import {
  derivePaymentStatus,
  resolveAmounts,
} from '@/modules/commission-plan/utils/payment-amounts';

const percent = (value: number) => ({ mode: PaymentAmountMode.PERCENT, value });
const fixed = (value: number) => ({ mode: PaymentAmountMode.FIXED, value });

describe('resolveAmounts', () => {
  it('splits a quote by percent and gives rounding to the last step', () => {
    expect(resolveAmounts([percent(50), percent(50)], 155)).toEqual([77, 78]);
  });

  it('keeps fixed sums as they are', () => {
    expect(resolveAmounts([fixed(2000), percent(100)], 10000)).toEqual([
      2000, 10000,
    ]);
  });

  it('adds up to the same share of the quote', () => {
    const amounts = resolveAmounts(
      [percent(30), percent(30), percent(40)],
      999,
    );
    expect(amounts.reduce((a, b) => a + b, 0)).toBe(999);
  });

  it('gives nothing to percents on a zero quote', () => {
    expect(resolveAmounts([percent(50), fixed(5)], 0)).toEqual([0, 5]);
  });
});

describe('derivePaymentStatus', () => {
  const paid = { paidAt: new Date() };
  const unpaid = { paidAt: null };

  it('is null with no steps', () => {
    expect(derivePaymentStatus([])).toBeNull();
  });

  it('follows the steps', () => {
    expect(derivePaymentStatus([unpaid, unpaid])).toBe('NOT_YET');
    expect(derivePaymentStatus([paid, unpaid])).toBe('PARTIAL');
    expect(derivePaymentStatus([paid, paid])).toBe('FULL');
  });
});
