import { medianStageDays } from '@/modules/commission-stages/utils/stage-timings';

const day = (n: number) => new Date(Date.UTC(2026, 0, 1) + n * 86_400_000);
const stage = (
  key: string,
  start: number,
  end: number | null,
  skipped = false,
) => ({
  key,
  startedAt: day(start),
  doneAt: end === null ? null : day(end),
  skipped,
});

describe('medianStageDays', () => {
  it('takes the median days per stage key', () => {
    const result = medianStageDays([
      [stage('sketch', 0, 2), stage('lines', 2, 8)],
      [stage('sketch', 0, 1), stage('lines', 1, 5)],
      [stage('sketch', 0, 3)],
    ]);
    expect(result.get('sketch')).toEqual({ days: 2, orders: 3 });
    expect(result.get('lines')).toEqual({ days: 5, orders: 2 });
  });

  it('leaves out unfinished and skipped stages', () => {
    const result = medianStageDays([
      [stage('sketch', 0, null), stage('color', 0, 4, true)],
    ]);
    expect(result.size).toBe(0);
  });

  it('counts anything under a day as one day', () => {
    const result = medianStageDays([[stage('sketch', 0, 0.2)]]);
    expect(result.get('sketch')).toEqual({ days: 1, orders: 1 });
  });
});
