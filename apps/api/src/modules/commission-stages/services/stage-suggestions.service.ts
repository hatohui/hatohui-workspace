import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  AiSuggestionKind,
  AppScope,
  CommissionStatus,
  type AiSuggestion,
  type Prisma,
} from '@prisma/client';
import { Database } from '@/infra/db';
import { RedisClient } from '@/infra/redis';
import { AiService, type AiJsonSchema } from '@/modules/ai/services/ai.service';
import {
  AI_LOCALE_NAMES,
  AI_TOOL_NAME,
  type AiLocale,
} from '@/modules/ai/ai.constants';
import {
  SUGGESTION_CALL,
  SUGGESTION_DAILY_KEY_PREFIX,
  SUGGESTION_DAILY_KEY_TTL_SECONDS,
  SUGGESTION_DAILY_LIMIT_DEFAULT,
  SUGGESTION_DAILY_LIMIT_PARAMETER,
  SUGGESTION_LIMITS,
} from '@/modules/commission-stages/commission-stages.constants';
import { CommissionStagesService } from '@/modules/commission-stages/services/commission-stages.service';
import {
  StageIdeaStatus,
  type StageIdeaDto,
  type StageSuggestionDto,
  type StageSuggestionRunDto,
  type StageSuggestionsDto,
} from '@/modules/commission-stages/dto/stage-suggestions.dto';
import { cleanStageIdeas } from '@/modules/commission-stages/utils/stage-ideas';
import { summarizeOrderHistory } from '@/modules/commission-stages/utils/order-history';

const IDEAS_SCHEMA: AiJsonSchema = {
  type: 'object',
  required: ['ideas'],
  properties: {
    ideas: {
      type: 'array',
      description: `At most ${SUGGESTION_LIMITS.ideas} missing stages; empty if the list already covers the work`,
      items: {
        type: 'object',
        required: ['label', 'reason', 'afterKey'],
        properties: {
          label: { type: 'string', description: 'Stage name, 1 to 3 words' },
          description: {
            type: 'string',
            description: 'What happens in this stage, one short line',
          },
          days: { type: 'number', description: 'Typical working days' },
          afterKey: {
            type: 'string',
            description:
              'Key of the existing stage this goes after, or an empty string for first',
          },
          reason: {
            type: 'string',
            description:
              'Why, said to the artist in one short sentence. Only use numbers given to you.',
          },
        },
      },
    },
  },
};

const SYSTEM_INSTRUCTION = [
  'You help an illustrator plan the stages of their commission work, so clients know what happens and when.',
  `Answer only by calling the ${AI_TOOL_NAME} tool.`,
  `Suggest at most ${SUGGESTION_LIMITS.ideas} stages that are missing from their list. Never repeat or rename an existing stage.`,
  'Suggest nothing when the list already covers the work.',
  'Ground each reason in the stages or the order history you are given. Never invent figures.',
].join(' ');

type IdeasPayload = { ideas: StageIdeaDto[] };

@Injectable()
export class StageSuggestionsService {
  private readonly logger = new Logger(StageSuggestionsService.name);

  constructor(
    private readonly db: Database,
    private readonly redis: RedisClient,
    private readonly ai: AiService,
    private readonly stages: CommissionStagesService,
  ) {}

  async getState(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<StageSuggestionsDto> {
    const [latest, finishedOrders, limitReached] = await Promise.all([
      this.db.aiSuggestion.findFirst({
        where: { artistId, commissionTypeId, commissionId: null },
        orderBy: { createdAt: 'desc' },
      }),
      this.countFinished(artistId, commissionTypeId),
      this.isOverLimit(artistId),
    ]);
    return {
      latest: latest ? toDto(latest) : null,
      finishedOrders,
      limitReached,
    };
  }

  /** One AI run for a list. Nothing in the list changes. */
  async run(
    artistId: string,
    commissionTypeId: string | null,
    locale: AiLocale = 'en',
  ): Promise<StageSuggestionRunDto> {
    const plan = await this.stages.getPlan(artistId, commissionTypeId);
    const state = await this.getState(artistId, commissionTypeId);
    if (state.limitReached) return { ...state, failed: false };
    await this.countRun(artistId);

    const kind =
      state.finishedOrders >= SUGGESTION_LIMITS.historyMinimum
        ? AiSuggestionKind.HISTORY
        : AiSuggestionKind.TYPE_STAGES;
    const [typeLabel, history] = await Promise.all([
      this.typeLabel(commissionTypeId),
      kind === AiSuggestionKind.HISTORY
        ? this.history(artistId, commissionTypeId)
        : null,
    ]);

    const prompt = [
      `Write labels, descriptions and reasons in ${AI_LOCALE_NAMES[locale]}.`,
      `Commission type: ${typeLabel ?? 'every type that shares this list'}.`,
      'Current stages, in order (the final delivery always comes last and is not listed):',
      JSON.stringify(
        plan.stages.map(({ key, label, description, days, active }) => ({
          key,
          label,
          description,
          days,
          active,
        })),
      ),
      history
        ? `How their last ${history.finishedOrders} finished orders went: ${JSON.stringify(history)}`
        : 'They have too few finished orders for history; judge from the stages and the type.',
    ].join('\n');

    const answer = await this.ai.generateJson<{ ideas?: unknown }>(
      'commission stage ideas',
      prompt,
      IDEAS_SCHEMA,
      SYSTEM_INSTRUCTION,
      SUGGESTION_CALL,
    );
    if (!answer) {
      this.logger.warn(`No stage ideas for artist ${artistId}`);
      return {
        ...(await this.getState(artistId, commissionTypeId)),
        failed: true,
      };
    }

    await this.db.aiSuggestion.create({
      data: {
        artistId,
        commissionTypeId,
        kind,
        finishedOrders: history?.finishedOrders ?? state.finishedOrders,
        payload: {
          ideas: cleanStageIdeas(answer.ideas, plan.stages),
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return {
      ...(await this.getState(artistId, commissionTypeId)),
      failed: false,
    };
  }

  /** Marks one idea added or dismissed. Adding it to the list is the editor's job. */
  async setIdeaStatus(
    artistId: string,
    suggestionId: string,
    ideaId: string,
    status: StageIdeaStatus.ADDED | StageIdeaStatus.DISMISSED,
  ): Promise<StageSuggestionDto> {
    const row = await this.db.aiSuggestion.findFirst({
      where: { id: suggestionId, artistId },
    });
    const payload = row ? readPayload(row) : null;
    if (!row || !payload?.ideas.some((idea) => idea.id === ideaId)) {
      throw new NotFoundException('Suggestion not found');
    }
    const updated = await this.db.aiSuggestion.update({
      where: { id: row.id },
      data: {
        payload: {
          ideas: payload.ideas.map((idea) =>
            idea.id === ideaId ? { ...idea, status } : idea,
          ),
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return toDto(updated);
  }

  private countFinished(
    artistId: string,
    commissionTypeId: string | null,
  ): Promise<number> {
    return this.db.commission.count({
      where: finishedWhere(artistId, commissionTypeId),
    });
  }

  private async history(artistId: string, commissionTypeId: string | null) {
    const orders = await this.db.commission.findMany({
      where: finishedWhere(artistId, commissionTypeId),
      orderBy: { updatedAt: 'desc' },
      take: SUGGESTION_LIMITS.historyOrders,
      select: {
        history: {
          select: { toStatus: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    return summarizeOrderHistory(orders.map((order) => order.history));
  }

  private async typeLabel(commissionTypeId: string | null) {
    if (!commissionTypeId) return null;
    const type = await this.db.commissionType.findUnique({
      where: { id: commissionTypeId },
      select: { label: true },
    });
    return type?.label ?? null;
  }

  private async dailyLimit(): Promise<number> {
    const row = await this.db.systemParameters.findUnique({
      where: {
        type_scope: {
          type: SUGGESTION_DAILY_LIMIT_PARAMETER,
          scope: AppScope.ART,
        },
      },
      select: { value: true },
    });
    const value = Number(row?.value);
    return Number.isInteger(value) && value >= 0
      ? value
      : SUGGESTION_DAILY_LIMIT_DEFAULT;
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
      await this.redis.expire(key, SUGGESTION_DAILY_KEY_TTL_SECONDS);
    }
  }
}

function finishedWhere(
  artistId: string,
  commissionTypeId: string | null,
): Prisma.CommissionWhereInput {
  return {
    artistId,
    status: CommissionStatus.COMPLETED,
    ...(commissionTypeId ? { detail: { commissionTypeId } } : {}),
  };
}

function dailyKey(artistId: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return `${SUGGESTION_DAILY_KEY_PREFIX}:${artistId}:${day}`;
}

function readPayload(row: AiSuggestion): IdeasPayload {
  const ideas = (row.payload as { ideas?: unknown } | null)?.ideas;
  return { ideas: Array.isArray(ideas) ? (ideas as StageIdeaDto[]) : [] };
}

function toDto(row: AiSuggestion): StageSuggestionDto {
  return {
    id: row.id,
    kind: row.kind,
    finishedOrders: row.finishedOrders,
    ideas: readPayload(row).ideas,
    createdAt: row.createdAt,
  };
}
