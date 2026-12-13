import {
  DELIVERY_STAGE_KEY,
  STAGE_LIMITS,
} from '@/modules/commission-stages/commission-stages.constants';

/** A key-safe version of a stage label, such as "line-art". */
export function stageSlug(label: string): string {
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

/** base, or base-2, base-3 … whichever is free. Never "delivery". Adds it to taken. */
export function uniqueStageKey(base: string, taken: Set<string>): string {
  let key = base;
  for (let n = 2; taken.has(key) || key === DELIVERY_STAGE_KEY; n += 1) {
    key = `${base}-${n}`;
  }
  taken.add(key);
  return key;
}
