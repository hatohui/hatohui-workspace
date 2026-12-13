/** SystemParameters type (scope ART) for order drafts per artist per day */
export const ORDER_DRAFT_DAILY_LIMIT_PARAMETER = 'art.ai.orderdraft.dailylimit';
export const ORDER_DRAFT_DAILY_LIMIT_DEFAULT = 20;
export const ORDER_DRAFT_DAILY_KEY_PREFIX = 'ai:order-draft';
/** A little over a day, so a key always outlives its UTC date */
export const ORDER_DRAFT_DAILY_KEY_TTL_SECONDS = 26 * 60 * 60;
/** Stops the cron and the request that queued a draft from both running it */
export const ORDER_DRAFT_LOCK_PREFIX = 'ai:order-draft:lock';
export const ORDER_DRAFT_LOCK_SECONDS = 120;

export const ORDER_DRAFT_CALL = {
  timeoutMs: 40_000,
  maxTokens: 2_000,
  temperature: 0.3,
} as const;

export const QUOTE_LIMITS = {
  stages: 20,
  payments: 10,
  label: 60,
  message: 2_000,
  note: 1_000,
  breakdown: 12,
  reason: 200,
  /** Days a finish date may be from today */
  days: 730,
} as const;

/** Working days of a stage with no days set */
export const DEFAULT_STAGE_DAYS = 3;
/** Five working days to a week */
export const WORK_WEEK_DAYS = 5;

/** Orders that are taking up the artist's time before this one */
export const QUEUE_AHEAD_STATUSES = [
  'ACCEPTED',
  'NOT_YET_STARTED',
  'QUEUED',
  'IN_PROGRESS',
  'SKETCH',
  'CONFIRMED',
  'ONGOING',
] as const;
