const DAY_MS = 24 * 60 * 60 * 1000;

export interface TimedStage {
  key: string;
  startedAt: Date | null;
  doneAt: Date | null;
  skipped: boolean;
}

/**
 * Median whole days each stage took across finished orders, by stage key.
 * A stage counts only when it was started and finished, and not skipped.
 * Anything under a day reads as one day.
 */
export function medianStageDays(
  orders: TimedStage[][],
): Map<string, { days: number; orders: number }> {
  const spans = new Map<string, number[]>();
  for (const stages of orders) {
    for (const stage of stages) {
      if (stage.skipped || !stage.startedAt || !stage.doneAt) continue;
      const ms = stage.doneAt.getTime() - stage.startedAt.getTime();
      if (ms < 0) continue;
      spans.set(stage.key, [...(spans.get(stage.key) ?? []), ms / DAY_MS]);
    }
  }

  const result = new Map<string, { days: number; orders: number }>();
  for (const [key, values] of spans) {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2
        ? sorted[middle]
        : (sorted[middle - 1] + sorted[middle]) / 2;
    result.set(key, {
      days: Math.max(1, Math.round(median)),
      orders: sorted.length,
    });
  }
  return result;
}
