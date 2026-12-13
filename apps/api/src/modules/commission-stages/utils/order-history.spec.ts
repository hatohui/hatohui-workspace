import { summarizeOrderHistory } from '@/modules/commission-stages/utils/order-history';
import { WORK_PHASES } from '@/modules/commission-stages/commission-stages.constants';

const day = (n: number) => new Date(Date.UTC(2026, 0, 1 + n));

describe('summarizeOrderHistory', () => {
  it('gives median days per phase and in total', () => {
    const summary = summarizeOrderHistory([
      [
        { toStatus: 'ACCEPTED', createdAt: day(0) },
        { toStatus: 'SKETCH', createdAt: day(1) },
        { toStatus: 'ONGOING', createdAt: day(3) },
        { toStatus: 'COMPLETED', createdAt: day(8) },
      ],
      [
        { toStatus: 'SKETCH', createdAt: day(0) },
        { toStatus: 'ONGOING', createdAt: day(4) },
        { toStatus: 'COMPLETED', createdAt: day(10) },
      ],
    ]);
    expect(summary.finishedOrders).toBe(2);
    expect(summary.medianTotalDays).toBe(9);
    expect(summary.medianPhaseDays[WORK_PHASES.SKETCH]).toBe(3);
    expect(summary.medianPhaseDays[WORK_PHASES.ONGOING]).toBe(5.5);
    expect(summary.ordersThatWentBack).toBe(0);
  });

  it('counts orders that moved back a status', () => {
    const summary = summarizeOrderHistory([
      [
        { toStatus: 'SKETCH', createdAt: day(0) },
        { toStatus: 'ONGOING', createdAt: day(2) },
        { toStatus: 'SKETCH', createdAt: day(3) },
        { toStatus: 'COMPLETED', createdAt: day(6) },
      ],
    ]);
    expect(summary.ordersThatWentBack).toBe(1);
    expect(summary.medianPhaseDays[WORK_PHASES.SKETCH]).toBe(5);
  });

  it('handles no orders', () => {
    expect(summarizeOrderHistory([])).toEqual({
      finishedOrders: 0,
      medianTotalDays: null,
      medianPhaseDays: {},
      ordersThatWentBack: 0,
    });
  });
});
