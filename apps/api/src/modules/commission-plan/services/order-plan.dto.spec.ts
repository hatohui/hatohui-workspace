import type { CommissionPayment, CommissionStage } from '@prisma/client';
import { toPlanDto } from '@/modules/commission-plan/services/order-plan.service';

const day = (n: number) => new Date(Date.UTC(2026, 11, n));

const stage = (
  id: string,
  position: number,
  extra: Partial<CommissionStage> = {},
): CommissionStage => ({
  id,
  commissionId: 'order',
  key: id,
  label: id.toUpperCase(),
  days: null,
  position,
  startedAt: null,
  doneAt: null,
  skipped: false,
  createdAt: day(1),
  updatedAt: day(1),
  ...extra,
});

const payment = (
  id: string,
  stageId: string | null,
  amount: number,
  paidAt: Date | null = null,
): CommissionPayment => ({
  id,
  commissionId: 'order',
  stageId,
  stageKey: stageId ?? 'delivery',
  label: null,
  mode: 'PERCENT',
  value: 50,
  amount,
  position: 0,
  paidAt,
  note: null,
  createdAt: day(1),
  updatedAt: day(1),
});

const order = {
  id: 'order',
  detail: {
    commissionTypeId: null,
    currency: 'USD',
    quote: 15600,
    estimateLow: null,
  },
};

describe('toPlanDto', () => {
  it('reads stage states, due steps and totals', () => {
    const plan = toPlanDto(
      order,
      'b',
      [
        stage('a', 0, { startedAt: day(2), doneAt: day(4) }),
        stage('b', 1, { startedAt: day(4) }),
        stage('c', 2, { skipped: true }),
        stage('d', 3),
      ],
      [payment('p1', 'a', 7800, day(5)), payment('p2', null, 7800)],
    );
    expect(plan.stages.map((item) => item.state)).toEqual([
      'DONE',
      'CURRENT',
      'SKIPPED',
      'NEXT',
    ]);
    expect(plan.payments.map((item) => [item.stageLabel, item.isDue])).toEqual([
      ['A', true],
      [null, false],
    ]);
    expect(plan).toMatchObject({
      planned: true,
      allDone: false,
      total: 15600,
      paid: 7800,
      paymentStatus: 'PARTIAL',
    });
  });

  it('makes the delivery step due once every stage is done', () => {
    const plan = toPlanDto(
      order,
      null,
      [stage('a', 0, { startedAt: day(2), doneAt: day(4) })],
      [payment('p2', null, 15600)],
    );
    expect(plan.allDone).toBe(true);
    expect(plan.payments[0].isDue).toBe(true);
  });

  it('reads an order with no plan', () => {
    expect(toPlanDto(order, null, [], [])).toMatchObject({
      planned: false,
      allDone: false,
      paymentStatus: null,
      total: 0,
    });
  });
});
