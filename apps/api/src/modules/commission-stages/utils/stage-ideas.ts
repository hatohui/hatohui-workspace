import { randomUUID } from 'node:crypto';
import {
  DELIVERY_STAGE_KEY,
  STAGE_LIMITS,
  SUGGESTION_LIMITS,
} from '@/modules/commission-stages/commission-stages.constants';
import {
  StageIdeaStatus,
  type StageIdeaDto,
} from '@/modules/commission-stages/dto/stage-suggestions.dto';
import type { StageDto } from '@/modules/commission-stages/dto/stage-plan.dto';

export interface RawStageIdea {
  label?: unknown;
  description?: unknown;
  days?: unknown;
  afterKey?: unknown;
  reason?: unknown;
}

const text = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

function slug(label: string): string {
  return (
    label
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, STAGE_LIMITS.key - 4) || 'stage'
  );
}

function uniqueKey(base: string, taken: Set<string>): string {
  let key = base;
  for (let n = 2; taken.has(key) || key === DELIVERY_STAGE_KEY; n += 1) {
    key = `${base}-${n}`;
  }
  taken.add(key);
  return key;
}

/**
 * Turns what the AI sent into ideas the editor can add as they are: known
 * places, fresh keys, sane lengths, and nothing that repeats a stage.
 */
export function cleanStageIdeas(
  raw: unknown,
  stages: StageDto[],
): StageIdeaDto[] {
  const list = Array.isArray(raw) ? (raw as RawStageIdea[]) : [];
  const keys = new Set(stages.map((stage) => stage.key));
  const labels = new Set(stages.map((stage) => stage.label.toLowerCase()));
  const lastKey = stages.at(-1)?.key ?? null;
  const ideas: StageIdeaDto[] = [];

  for (const item of list) {
    if (ideas.length >= SUGGESTION_LIMITS.ideas) break;
    const label = text(item?.label, STAGE_LIMITS.label);
    const reason = text(item?.reason, SUGGESTION_LIMITS.reason);
    if (!label || !reason || labels.has(label.toLowerCase())) continue;
    labels.add(label.toLowerCase());

    const days =
      typeof item.days === 'number' && Number.isFinite(item.days)
        ? Math.min(Math.max(Math.round(item.days), 0), STAGE_LIMITS.days)
        : null;
    const afterKey =
      item.afterKey === null || item.afterKey === ''
        ? null
        : typeof item.afterKey === 'string' && keys.has(item.afterKey)
          ? item.afterKey
          : lastKey;

    ideas.push({
      id: randomUUID(),
      key: uniqueKey(slug(label), keys),
      label,
      description: text(item.description, STAGE_LIMITS.description) || null,
      days,
      afterKey,
      reason,
      status: StageIdeaStatus.PENDING,
    });
  }
  return ideas;
}
