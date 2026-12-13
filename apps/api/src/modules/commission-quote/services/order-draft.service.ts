import { Injectable, Logger } from '@nestjs/common';
import {
  AiSuggestionKind,
  AppScope,
  ProcessType,
  type AiSuggestion,
  type Prisma,
} from '@prisma/client';
import { Database } from '@/infra/db';
import { RedisClient } from '@/infra/redis';
import { AiService, type AiJsonSchema } from '@/modules/ai/services/ai.service';
import { AI_TOOL_NAME } from '@/modules/ai/ai.constants';
import { ProcessQueueService } from '@/modules/process-queue/services/process-queue.service';
import {
  ORDER_DRAFT_CALL,
  ORDER_DRAFT_DAILY_KEY_PREFIX,
  ORDER_DRAFT_DAILY_KEY_TTL_SECONDS,
  ORDER_DRAFT_DAILY_LIMIT_DEFAULT,
  ORDER_DRAFT_DAILY_LIMIT_PARAMETER,
  ORDER_DRAFT_LOCK_PREFIX,
  ORDER_DRAFT_LOCK_SECONDS,
  QUOTE_LIMITS,
} from '@/modules/commission-quote/commission-quote.constants';
import {
  QuoteDraftState,
  type QuotePlanDto,
} from '@/modules/commission-quote/dto/quote-review.dto';
import { cleanOrderDraft } from '@/modules/commission-quote/utils/quote-plan';
import {
  QuoteBasisService,
  quoteOrderInclude,
} from '@/modules/commission-quote/services/quote-basis.service';

const DRAFT_SCHEMA: AiJsonSchema = {
  type: 'object',
  required: ['quote', 'breakdown', 'stages', 'finishInWorkingDays', 'message'],
  properties: {
    quote: {
      type: 'number',
      description:
        "Total price in the currency's smallest unit, like the amounts you are given",
    },
    breakdown: {
      type: 'array',
      description: `At most ${QUOTE_LIMITS.breakdown} lines that add up to the quote`,
      items: {
        type: 'object',
        required: ['label', 'amount'],
        properties: {
          label: { type: 'string', description: 'Short line, a few words' },
          amount: {
            type: 'number',
            description: 'Signed amount in the smallest unit',
          },
        },
      },
    },
    stages: {
      type: 'array',
      description:
        'The work stages for this order, in order. Use the artist stage labels; drop one only if this order clearly skips it.',
      items: {
        type: 'object',
        required: ['label'],
        properties: {
          label: { type: 'string' },
          days: { type: 'number', description: 'Working days' },
        },
      },
    },
    finishInWorkingDays: {
      type: 'number',
      description:
        'Working days from today until the finished files, counting the queue',
    },
    message: {
      type: 'string',
      description:
        'One or two warm, plain sentences from the artist to the client about their idea. No prices, dates or promises.',
    },
  },
};

const SYSTEM_INSTRUCTION = [
  'You draft a commission quote for an illustrator to review before it goes to a client.',
  `Answer only by calling the ${AI_TOOL_NAME} tool.`,
  'Start from the price the form gives. Only raise it for work the client asked for that the form does not price, and say what in a breakdown line.',
  'Never go below the form price unless a breakdown line with a negative amount says why.',
  'Use only the numbers you are given. Never invent fees, discounts or figures.',
  "Write the message in the same language as the client's idea.",
].join(' ');

type DraftPayload =
  | { status: 'ready'; plan: QuotePlanDto }
  | { status: 'drafting' | 'failed' | 'discarded' };

/**
 * One AI draft per accepted order: price with its lines, stages and a
 * finish date. It runs through the process queue and changes nothing on the
 * order until the artist sends the quote.
 */
@Injectable()
export class OrderDraftService {
  private readonly logger = new Logger(OrderDraftService.name);

  constructor(
    private readonly db: Database,
    private readonly redis: RedisClient,
    private readonly ai: AiService,
    private readonly queue: ProcessQueueService,
    private readonly basis: QuoteBasisService,
  ) {}

  async state(
    artistId: string,
    commissionId: string,
  ): Promise<{ state: QuoteDraftState; draft: QuotePlanDto | null }> {
    const [job, locked, latest] = await Promise.all([
      this.queue.findFor(ProcessType.COMMISSION_ORDER_DRAFT, commissionId),
      this.redis.exists(lockKey(commissionId)),
      this.latest(commissionId),
    ]);
    const payload = latest ? readPayload(latest) : null;
    if (job || locked) return { state: QuoteDraftState.DRAFTING, draft: null };
    // A run that never finished counts as failed, so the artist can retry.
    if (payload?.status === 'drafting')
      return { state: QuoteDraftState.FAILED, draft: null };
    if (payload?.status === 'ready')
      return { state: QuoteDraftState.READY, draft: payload.plan };
    if (payload?.status === 'failed')
      return { state: QuoteDraftState.FAILED, draft: null };
    if (payload?.status === 'discarded')
      return { state: QuoteDraftState.DISCARDED, draft: null };
    return {
      state: (await this.isOverLimit(artistId))
        ? QuoteDraftState.LIMIT
        : QuoteDraftState.NONE,
      draft: null,
    };
  }

  /**
   * Queues a draft and starts it straight away; the cron picks it up if this
   * run is cut short. Returns false when the day's drafts are used up.
   */
  async request(artistId: string, commissionId: string): Promise<boolean> {
    if (await this.isOverLimit(artistId)) return false;
    await this.db.aiSuggestion.create({
      data: {
        artistId,
        commissionId,
        kind: AiSuggestionKind.ORDER_DRAFT,
        payload: { status: 'drafting' },
      },
    });
    await this.queue.schedule(
      ProcessType.COMMISSION_ORDER_DRAFT,
      commissionId,
      new Date(),
    );
    void this.runNow(commissionId);
    return true;
  }

  async discard(commissionId: string): Promise<void> {
    await this.queue.clearForRef(
      ProcessType.COMMISSION_ORDER_DRAFT,
      commissionId,
    );
    const latest = await this.latest(commissionId);
    if (latest) {
      await this.db.aiSuggestion.update({
        where: { id: latest.id },
        data: { payload: { status: 'discarded' } },
      });
    }
  }

  dailyLimit(): Promise<number> {
    return this.db.systemParameters
      .findUnique({
        where: {
          type_scope: {
            type: ORDER_DRAFT_DAILY_LIMIT_PARAMETER,
            scope: AppScope.ART,
          },
        },
        select: { value: true },
      })
      .then((row) => {
        const value = Number(row?.value);
        return Number.isInteger(value) && value >= 0
          ? value
          : ORDER_DRAFT_DAILY_LIMIT_DEFAULT;
      });
  }

  /** The queue job. An AI failure is saved as a failed draft, never thrown. */
  async run(commissionId: string): Promise<void> {
    const got = await this.redis.set(
      lockKey(commissionId),
      '1',
      'EX',
      ORDER_DRAFT_LOCK_SECONDS,
      'NX',
    );
    if (got !== 'OK') return;
    try {
      await this.draft(commissionId);
    } finally {
      await this.redis.del(lockKey(commissionId));
    }
  }

  private async runNow(commissionId: string): Promise<void> {
    try {
      await this.run(commissionId);
      await this.queue.clearForRef(
        ProcessType.COMMISSION_ORDER_DRAFT,
        commissionId,
      );
    } catch (error) {
      // The queued job stays and the cron tries again.
      this.logger.warn(`Order draft ${commissionId} failed: ${error}`);
    }
  }

  private async draft(commissionId: string): Promise<void> {
    const order = await this.db.commission.findUnique({
      where: { id: commissionId },
      include: quoteOrderInclude,
    });
    if (!order?.detail || order.purgedAt) return;
    if (order.detail.quoteAgreedAt) return;

    await this.countRun(order.artistId);
    const today = new Date();
    const basis = await this.basis.build(order, today);
    const prompt = [
      `Currency: ${order.detail.currency}. Amounts are in its smallest unit.`,
      `Commission type: ${basis.typeLabel || 'not set'}.`,
      `Form price: ${basis.fromPrices.quote}, made of ${JSON.stringify(basis.fromPrices.breakdown)}.`,
      `Client's answers: ${JSON.stringify(
        basis.answers.map((answer) => ({
          question: answer.label,
          choices: answer.choices.map((choice) => choice.label),
          text: answer.text,
          number: answer.number,
          date: answer.date,
        })),
      )}.`,
      `Client's idea: ${ideaText(order.detail.idea)}`,
      `Reference images attached: ${order.detail.referenceAssets.length}.`,
      `Artist stages in order, with working days: ${JSON.stringify(
        basis.fromPrices.stages.map(({ label, days }) => ({ label, days })),
      )}.`,
      `Working days of other orders before this one: ${basis.timing.queueDays}.`,
      basis.timing.asked
        ? `The client asked for it by ${basis.timing.asked}; today is ${today.toISOString().slice(0, 10)}.`
        : 'The client asked for no particular date.',
    ].join('\n');

    const answer = await this.ai.generateJson<Record<string, unknown>>(
      'commission order draft',
      prompt,
      DRAFT_SCHEMA,
      SYSTEM_INSTRUCTION,
      ORDER_DRAFT_CALL,
    );
    const plan = answer
      ? cleanOrderDraft(answer, basis.fromPrices, today, basis.timing.queueDays)
      : null;
    if (!plan) this.logger.warn(`No order draft for ${commissionId}`);

    const payload = (plan
      ? { status: 'ready', plan }
      : { status: 'failed' }) as unknown as Prisma.InputJsonValue;
    const latest = await this.latest(commissionId);
    if (latest && readPayload(latest)?.status === 'drafting') {
      await this.db.aiSuggestion.update({
        where: { id: latest.id },
        data: { payload },
      });
    } else {
      await this.db.aiSuggestion.create({
        data: {
          artistId: order.artistId,
          commissionId,
          kind: AiSuggestionKind.ORDER_DRAFT,
          payload,
        },
      });
    }
  }

  private latest(commissionId: string) {
    return this.db.aiSuggestion.findFirst({
      where: { commissionId, kind: AiSuggestionKind.ORDER_DRAFT },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async isOverLimit(artistId: string): Promise<boolean> {
    const [used, limit] = await Promise.all([
      this.redis.get(dailyKey(artistId)),
      this.dailyLimit(),
    ]);
    return Number(used ?? 0) >= limit;
  }

  private async countRun(artistId: string): Promise<void> {
    const key = dailyKey(artistId);
    const used = await this.redis.incr(key);
    if (used === 1) {
      await this.redis.expire(key, ORDER_DRAFT_DAILY_KEY_TTL_SECONDS);
    }
  }
}

function lockKey(commissionId: string): string {
  return `${ORDER_DRAFT_LOCK_PREFIX}:${commissionId}`;
}

function dailyKey(artistId: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return `${ORDER_DRAFT_DAILY_KEY_PREFIX}:${artistId}:${day}`;
}

export function readPayload(
  row: Pick<AiSuggestion, 'payload'>,
): DraftPayload | null {
  const payload = row.payload as { status?: unknown; plan?: unknown } | null;
  if (payload?.status === 'ready' && payload.plan)
    return { status: 'ready', plan: payload.plan as QuotePlanDto };
  if (
    payload?.status === 'drafting' ||
    payload?.status === 'failed' ||
    payload?.status === 'discarded'
  )
    return { status: payload.status };
  return null;
}

/** The idea's words, for the prompt */
function ideaText(doc: unknown): string {
  const parts: string[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    const { text, content } = node as { text?: unknown; content?: unknown };
    if (typeof text === 'string') parts.push(text);
    if (Array.isArray(content)) content.forEach(walk);
  };
  walk(doc);
  return parts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 2_000);
}
