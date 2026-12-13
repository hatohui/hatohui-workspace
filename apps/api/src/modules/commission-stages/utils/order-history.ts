import type { CommissionStatus } from '@prisma/client';
import {
  WORK_PHASES,
  WORK_STATUS_ORDER,
} from '@/modules/commission-stages/commission-stages.constants';

export interface StatusChange {
  toStatus: CommissionStatus;
  createdAt: Date;
}

export interface OrderHistorySummary {
  finishedOrders: number;
  /** Median days from the work starting to the order being finished */
  medianTotalDays: number | null;
  /** Median days spent in each working status, by plain name */
  medianPhaseDays: Record<string, number>;
  /** Orders that moved back to an earlier status at least once */
  ordersThatWentBack: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const START_STATUSES = new Set<CommissionStatus>([
  'ACCEPTED',
  'NOT_YET_STARTED',
  'QUEUED',
  'SKETCH',
]);

const rank = (status: CommissionStatus) =>
  (WORK_STATUS_ORDER as readonly string[]).indexOf(status);

const toDays = (ms: number) => Math.round((ms / DAY_MS) * 10) / 10;

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const value =
    sorted.length % 2
      ? sorted[middle]
      : (sorted[middle - 1] + sorted[middle]) / 2;
  return Math.round(value * 10) / 10;
}

/**
 * Durations and back-steps from finished orders' status changes. Only
 * timings and counts: no notes, names or anything a client wrote.
 */
export function summarizeOrderHistory(
  orders: StatusChange[][],
): OrderHistorySummary {
  const totals: number[] = [];
  const phases = new Map<string, number[]>();
  let ordersThatWentBack = 0;

  for (const changes of orders) {
    const sorted = [...changes].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );
    const start = sorted.find((change) => START_STATUSES.has(change.toStatus));
    const end = sorted.findLast((change) => change.toStatus === 'COMPLETED');
    if (start && end && end.createdAt >= start.createdAt) {
      totals.push(toDays(end.createdAt.getTime() - start.createdAt.getTime()));
    }

    const spent = new Map<string, number>();
    let wentBack = false;
    sorted.forEach((change, index) => {
      const previous = sorted[index - 1];
      if (previous && rank(change.toStatus) < rank(previous.toStatus)) {
        wentBack = true;
      }
      const next = sorted[index + 1];
      const phase = WORK_PHASES[change.toStatus as keyof typeof WORK_PHASES];
      if (!next || !phase) return;
      spent.set(
        phase,
        (spent.get(phase) ?? 0) +
          (next.createdAt.getTime() - change.createdAt.getTime()),
      );
    });
    if (wentBack) ordersThatWentBack += 1;
    for (const [phase, ms] of spent) {
      phases.set(phase, [...(phases.get(phase) ?? []), toDays(ms)]);
    }
  }

  const medianPhaseDays: Record<string, number> = {};
  for (const [phase, values] of phases) {
    const value = median(values);
    if (value !== null) medianPhaseDays[phase] = value;
  }

  return {
    finishedOrders: orders.length,
    medianTotalDays: median(totals),
    medianPhaseDays,
    ordersThatWentBack,
  };
}
