import type {
  CommentDto,
  CommissionProgressDto,
  CommissionPublicDetailDto,
  OrderPaymentDto,
  OrderPlanDto,
  OrderStageDto,
} from '@hatohui/models';
import { isOrderClosed } from './order-detail';

const DELIVERY_STAGE_KEY = 'delivery';

/** Statuses where the quote and deposit come before any work. */
const BEFORE_WORK_STATUSES: readonly CommissionPublicDetailDto['status'][] = [
  'PENDING',
  'ACCEPTED',
  'NOT_YET_STARTED',
  'QUEUED',
];

/** Statuses where a sent quote can still be agreed to. */
const AGREEABLE_STATUSES: readonly CommissionPublicDetailDto['status'][] = [
  'ACCEPTED',
  'NOT_YET_STARTED',
  'QUEUED',
];

/** The client can say yes to the quote on their order page. */
export function canAgreeToQuote(commission: CommissionPublicDetailDto) {
  return (
    !!commission.quoteSentAt &&
    !commission.quoteAgreedAt &&
    AGREEABLE_STATUSES.includes(commission.status)
  );
}

/** The one thing the client should know or do right now. */
export type ClientMoment =
  | { kind: 'closed' }
  | { kind: 'delivered'; at: string; images: string[] }
  | {
      kind: 'review';
      post: CommissionProgressDto;
      next: OrderStageDto | null;
    }
  | {
      kind: 'changes';
      post: CommissionProgressDto;
      request: CommentDto;
      next: OrderStageDto | null;
    }
  | { kind: 'finalDue'; image: string | null }
  | { kind: 'paymentDue'; payment: OrderPaymentDto }
  | {
      kind: 'lockIn';
      deposit: OrderPaymentDto | null;
      firstStage: OrderStageDto | null;
    }
  | { kind: 'reading' }
  | {
      kind: 'approved';
      post: CommissionProgressDto;
      current: OrderStageDto | null;
    }
  | { kind: 'working'; current: OrderStageDto | null };

export function currentStageOfPlan(plan: OrderPlanDto | null) {
  if (!plan?.currentStageId) return null;
  return plan.stages.find((stage) => stage.id === plan.currentStageId) ?? null;
}

function stageAfter(plan: OrderPlanDto | null, stage: OrderStageDto | null) {
  if (!plan || !stage) return null;
  return (
    plan.stages.find(
      (item) => item.position > stage.position && item.state !== 'SKIPPED',
    ) ?? null
  );
}

/** The newest post that asked the client for an OK. */
export function latestApprovalPost(progress: CommissionProgressDto[]) {
  return (
    [...progress]
      .filter((post) => post.requestsApproval)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
  );
}

/**
 * The client's comment when it is the newest word on a post: they asked for
 * changes and the artist hasn't answered yet.
 */
function changeRequestOn(post: CommissionProgressDto) {
  const latest =
    [...post.comments].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )[0] ?? null;
  return latest?.authorRole === 'CLIENT' ? latest : null;
}

function finalPost(progress: CommissionProgressDto[]) {
  return (
    [...progress]
      .filter((post) => post.isFinal)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
  );
}

export function clientMoment(
  commission: CommissionPublicDetailDto,
  progress: CommissionProgressDto[],
): ClientMoment {
  const plan = commission.plan;
  if (isOrderClosed(commission.status)) return { kind: 'closed' };

  const final = finalPost(progress);
  if (commission.deliveredAt || commission.status === 'COMPLETED') {
    return {
      kind: 'delivered',
      at: commission.deliveredAt ?? commission.updatedAt,
      images: final?.images ?? [],
    };
  }

  const approval = latestApprovalPost(progress);
  const current = currentStageOfPlan(plan);
  if (approval && !approval.approvedAt) {
    const request = changeRequestOn(approval);
    if (request)
      return {
        kind: 'changes',
        post: approval,
        request,
        next: stageAfter(plan, current),
      };
    return { kind: 'review', post: approval, next: stageAfter(plan, current) };
  }

  const unpaid = plan?.payments.filter((payment) => !payment.paidAt) ?? [];
  if (plan?.allDone && unpaid.length > 0) {
    return { kind: 'finalDue', image: final?.images[0] ?? null };
  }

  const started = plan?.stages.some(
    (stage) => stage.startedAt !== null || stage.doneAt !== null,
  );
  if (!started && BEFORE_WORK_STATUSES.includes(commission.status)) {
    if (commission.quote === null) {
      return commission.status === 'PENDING'
        ? { kind: 'reading' }
        : { kind: 'working', current: null };
    }
    const deposit = plan?.payments[0] ?? null;
    if (!deposit || !deposit.paidAt) {
      return {
        kind: 'lockIn',
        deposit,
        firstStage:
          plan?.stages.find((stage) => stage.state !== 'SKIPPED') ?? null,
      };
    }
  }

  const due = unpaid.find((payment) => payment.isDue);
  if (due) return { kind: 'paymentDue', payment: due };

  if (approval?.approvedAt && approval === newest(progress)) {
    return { kind: 'approved', post: approval, current };
  }
  return { kind: 'working', current };
}

function newest(progress: CommissionProgressDto[]) {
  return (
    [...progress].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ??
    null
  );
}

export type ProgressEntryState = 'done' | 'current' | 'next';

export type ProgressEntry =
  | {
      kind: 'request' | 'quote' | 'delivery';
      id: string;
      state: ProgressEntryState;
      at: string | null;
    }
  | {
      kind: 'stage';
      id: string;
      state: ProgressEntryState;
      stage: OrderStageDto;
    }
  | {
      kind: 'payment';
      id: string;
      state: ProgressEntryState;
      payment: OrderPaymentDto;
      role: 'deposit' | 'final' | 'middle' | 'only';
      beforeStage: string | null;
    };

/**
 * Everything on the order from request to delivery, in order. Each payment
 * step sits just before the stage it is tied to.
 */
export function clientProgress(
  commission: CommissionPublicDetailDto,
): ProgressEntry[] {
  const plan = commission.plan;
  const quoted = commission.quote !== null;
  const entries: ProgressEntry[] = [
    {
      kind: 'request',
      id: 'request',
      state: 'done',
      at: commission.createdAt,
    },
    {
      kind: 'quote',
      id: 'quote',
      state: quoted ? 'done' : 'current',
      at: commission.quoteSentAt,
    },
  ];
  if (!plan) {
    const delivered = Boolean(commission.deliveredAt);
    entries.push({
      kind: 'delivery',
      id: 'delivery',
      state: delivered ? 'done' : quoted ? 'current' : 'next',
      at: commission.deliveredAt,
    });
    return entries;
  }

  const stages = plan.stages.filter((stage) => stage.state !== 'SKIPPED');
  const payments = plan.payments;
  const roleOf = (index: number) =>
    payments.length === 1
      ? 'only'
      : index === 0
        ? 'deposit'
        : index === payments.length - 1
          ? 'final'
          : 'middle';
  const paymentEntry = (
    payment: OrderPaymentDto,
    beforeStage: string | null,
  ): ProgressEntry => ({
    kind: 'payment',
    id: payment.id,
    state: payment.paidAt ? 'done' : 'next',
    payment,
    role: roleOf(payments.indexOf(payment)),
    beforeStage,
  });

  const placed = new Set<string>();
  for (const stage of stages) {
    for (const payment of payments) {
      if (payment.stageId === stage.id) {
        entries.push(paymentEntry(payment, stage.label));
        placed.add(payment.id);
      }
    }
    entries.push({
      kind: 'stage',
      id: stage.id,
      state:
        stage.state === 'DONE'
          ? 'done'
          : stage.state === 'CURRENT'
            ? 'current'
            : 'next',
      stage,
    });
  }
  // Steps not tied to a stage are due on delivery.
  const loose = payments.filter((payment) => !placed.has(payment.id));
  if (loose.length > 0) {
    const last = entries.at(-1);
    const delivery =
      last?.kind === 'stage' && last.stage.key === DELIVERY_STAGE_KEY
        ? last
        : null;
    const rest = loose.map((payment) =>
      paymentEntry(payment, delivery?.stage.label ?? null),
    );
    if (delivery) entries.splice(entries.length - 1, 0, ...rest);
    else entries.push(...rest);
  }

  if (!plan.currentStageId && !plan.allDone && quoted) {
    // Between quote and work: the first open step is what comes next.
    const first = entries.find((entry) => entry.state === 'next');
    if (first) first.state = 'current';
  }
  return entries;
}

/**
 * A stage or post name for use mid-sentence: in English the first letter
 * goes lower case ("Line art" reads "line art"), unless it starts a short
 * form like "WIP".
 */
export function inSentence(label: string, language: string) {
  if (!language.startsWith('en') || label.length === 0) return label;
  const [first, second] = label;
  if (
    second &&
    second === second.toLocaleUpperCase('en') &&
    /\p{L}/u.test(second)
  ) {
    return label;
  }
  return first.toLocaleLowerCase('en') + label.slice(1);
}
