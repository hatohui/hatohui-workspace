import { PaymentAmountMode } from '@prisma/client';
import {
  derivePaymentStatus,
  resolveAmounts,
  spreadDue,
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

describe('spreadDue', () => {
  const paid = (amount: number) => ({ amount, paid: true });
  const due = (amount: number) => ({ amount, paid: false });

  it('puts the whole price change on the steps still due', () => {
    expect(spreadDue([paid(5000), due(5000)], 12000)).toEqual({
      amounts: [5000, 7000],
      extra: 0,
    });
  });

  it('keeps the share of each due step and adds up to the new price', () => {
    const { amounts } = spreadDue([paid(3000), due(3000), due(4000)], 13001);
    expect(amounts[0]).toBe(3000);
    expect(amounts[1]).toBe(4286);
    expect(amounts.reduce((a, b) => a + b, 0)).toBe(13001);
  });

  it('shares evenly when the due steps were all zero', () => {
    expect(spreadDue([paid(100), due(0), due(0)], 301).amounts).toEqual([
      100, 100, 101,
    ]);
  });

  it('never asks for less than nothing', () => {
    expect(spreadDue([paid(8000), due(2000)], 6000).amounts).toEqual([8000, 0]);
  });

  it('hands back the rest when every step is paid', () => {
    expect(spreadDue([paid(5000), paid(5000)], 12000)).toEqual({
      amounts: [5000, 5000],
      extra: 2000,
    });
  });
});
