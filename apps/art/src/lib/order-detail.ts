import type {
  CommentDto,
  CommissionDetailDto,
  CommissionProgressDto,
  OrderPaymentDto,
  OrderPlanDto,
  OrderStageDto,
} from '@hatohui/models';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from `from` to `now`, never below zero. */
export function daysSince(from: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(from).getTime()) / DAY_MS));
}

export interface StageTiming {
  elapsed: number;
  /** Days left on the plan; null when the stage has no planned length. */
  left: number | null;
}

export function stageTiming(stage: OrderStageDto, now: number): StageTiming {
  const elapsed = stage.startedAt ? daysSince(stage.startedAt, now) : 0;
  return {
    elapsed,
    left: stage.days == null ? null : stage.days - elapsed,
  };
}

export function currentStageOf(plan: OrderPlanDto | undefined) {
  if (!plan?.currentStageId) return null;
  return plan.stages.find((stage) => stage.id === plan.currentStageId) ?? null;
}

/** The first stage that is neither done nor skipped, when none is running. */
export function nextOpenStage(plan: OrderPlanDto) {
  return plan.stages.find((stage) => stage.state === 'NEXT') ?? null;
}

/** Payment steps grouped under the stage they are tied to; `null` is delivery. */
export function paymentsByStage(payments: OrderPaymentDto[]) {
  const map = new Map<string | null, OrderPaymentDto[]>();
  for (const payment of payments) {
    const list = map.get(payment.stageId) ?? [];
    list.push(payment);
    map.set(payment.stageId, list);
  }
  return map;
}

export type OrderHistoryEntry =
  | {
      kind: 'status';
      id: string;
      at: string;
      status: CommissionDetailDto['history'][number]['toStatus'];
      note: string | null;
    }
  | { kind: 'stage'; id: string; at: string; label: string }
  | { kind: 'payment'; id: string; at: string; payment: OrderPaymentDto };

/** Status changes, finished stages and paid steps, newest first. */
export function orderHistory(
  commission: CommissionDetailDto,
  plan: OrderPlanDto | undefined,
): OrderHistoryEntry[] {
  const entries: OrderHistoryEntry[] = commission.history.map((entry) => ({
    kind: 'status',
    id: entry.id,
    at: entry.createdAt,
    status: entry.toStatus,
    note: entry.note,
  }));
  for (const stage of plan?.stages ?? []) {
    if (stage.doneAt && stage.state === 'DONE') {
      entries.push({
        kind: 'stage',
        id: stage.id,
        at: stage.doneAt,
        label: stage.label,
      });
    }
  }
  for (const payment of plan?.payments ?? []) {
    if (payment.paidAt) {
      entries.push({
        kind: 'payment',
        id: payment.id,
        at: payment.paidAt,
        payment,
      });
    }
  }
  return entries.sort((a, b) => b.at.localeCompare(a.at));
}

/** When the client last opened an update, if they ever did. */
export function clientLastLooked(posts: CommissionProgressDto[]) {
  let latest: string | null = null;
  for (const post of posts) {
    if (post.seenByClientAt && (!latest || post.seenByClientAt > latest)) {
      latest = post.seenByClientAt;
    }
  }
  return latest;
}

/** Notes on the order itself, not on one update. */
export function orderNotes(comments: CommentDto[]) {
  return comments.filter((comment) => comment.progressId == null);
}

export type OrderFeedItem =
  | { kind: 'post'; at: string; post: CommissionProgressDto }
  | { kind: 'note'; at: string; note: CommentDto };

export function orderFeed(
  posts: CommissionProgressDto[],
  notes: CommentDto[],
): OrderFeedItem[] {
  return [
    ...posts.map((post) => ({
      kind: 'post' as const,
      at: post.createdAt,
      post,
    })),
    ...notes.map((note) => ({
      kind: 'note' as const,
      at: note.createdAt,
      note,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));
}

type OrderStatus = CommissionDetailDto['status'];

/** Accepted orders whose work has not started on the new stages yet. */
export const ORDER_STARTABLE_STATUSES: readonly OrderStatus[] = [
  'ACCEPTED',
  'NOT_YET_STARTED',
  'QUEUED',
  'SKETCH',
  'CONFIRMED',
  'ONGOING',
];

/** Orders whose stages and payment steps can still change. */
export function isPlanEditable(status: OrderStatus) {
  return (
    status === 'IN_PROGRESS' ||
    status === 'COMPLETED' ||
    ORDER_STARTABLE_STATUSES.includes(status)
  );
}

export function isOrderClosed(status: OrderStatus) {
  return status === 'DECLINED' || status === 'CANCELLED';
}
