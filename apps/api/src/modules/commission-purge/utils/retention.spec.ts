import { limitsFrom, daysFrom } from './retention';

describe('retention', () => {
  it('falls back when parameters are missing or bad', () => {
    const limits = limitsFrom(
      new Map([
        ['art.commission.retention.completed.max', 'abc'],
        ['art.commission.retention.declined.max', '0'],
      ]),
    );
    expect(limits.COMPLETED).toEqual({ default: 30, max: 365 });
    expect(limits.DECLINED).toEqual({ default: 7, max: 90 });
  });

  it('reads parameters and keeps the default under the max', () => {
    const limits = limitsFrom(
      new Map([
        ['art.commission.retention.cancelled.default', '60'],
        ['art.commission.retention.cancelled.max', '45'],
      ]),
    );
    expect(limits.CANCELLED).toEqual({ default: 45, max: 45 });
  });

  it('uses the artist value inside the max, else the default', () => {
    const limits = limitsFrom(new Map());
    const days = daysFrom(
      new Map([
        ['art.commission.retention.completed', '10'],
        ['art.commission.retention.declined', '500'],
        ['art.commission.retention.cancelled', '-3'],
      ]),
      limits,
    );
    expect(days).toEqual({ COMPLETED: 10, DECLINED: 90, CANCELLED: 30 });
  });
});
