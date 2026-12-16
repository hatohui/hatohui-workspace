/** Payment steps due before the final files point at this key. */
export const DELIVERY_STAGE_KEY = 'delivery';

export const STAGE_LIMITS = {
  stages: 20,
  payments: 10,
  key: 40,
  label: 60,
  description: 200,
  days: 365,
  percent: 100,
  fixed: 1_000_000_000,
} as const;

export const STAGE_KEY_PATTERN = /^[a-z0-9-]+$/;

/** The list an artist starts from before they edit their own. */
export const STARTER_STAGES = [
  {
    key: 'sketch',
    label: 'Sketch',
    description: 'Rough pose and layout for you to approve',
    days: 3,
  },
  {
    key: 'line-art',
    label: 'Line art',
    description: 'Clean lines over the approved sketch',
    days: 4,
  },
  {
    key: 'flat-colours',
    label: 'Flat colours',
    description: 'Base colours, no shading yet',
    days: 3,
  },
  {
    key: 'rendering',
    label: 'Rendering',
    description: 'Shading, lighting and final touches',
    days: 5,
  },
] as const;

/** "How long stages really take": recent finished orders it reads */
export const TIMING_LIMITS = {
  orders: 12,
  minimum: 5,
} as const;

export const STARTER_PAYMENTS = [
  { stageKey: 'sketch', amount: 50 },
  { stageKey: DELIVERY_STAGE_KEY, amount: 50 },
] as const;

export const SUGGESTION_LIMITS = {
  /** Ideas one run may add */
  ideas: 3,
  /** Finished orders a run looks at */
  historyOrders: 30,
  /** Finished orders before a run is about history, not just the stages */
  historyMinimum: 5,
  reason: 160,
} as const;

/** SystemParameters type (scope ART) for runs per artist per day */
export const SUGGESTION_DAILY_LIMIT_PARAMETER = 'art.ai.dailylimit';
export const SUGGESTION_DAILY_LIMIT_DEFAULT = 10;
export const SUGGESTION_DAILY_KEY_PREFIX = 'ai:stage-suggest';
/** A little over a day, so a key always outlives its UTC date */
export const SUGGESTION_DAILY_KEY_TTL_SECONDS = 26 * 60 * 60;

export const SUGGESTION_CALL = {
  timeoutMs: 30_000,
  maxTokens: 1_500,
  temperature: 0.3,
} as const;

/** Order statuses in the order work moves, for reading status history */
export const WORK_STATUS_ORDER = [
  'PENDING',
  'ACCEPTED',
  'NOT_YET_STARTED',
  'QUEUED',
  'SKETCH',
  'CONFIRMED',
  'ONGOING',
  'COMPLETED',
] as const;

/** Statuses an order spends working time in, with a plain name for the AI */
export const WORK_PHASES = {
  QUEUED: 'waiting to start',
  SKETCH: 'sketching, before the client approves',
  CONFIRMED: 'approved sketch, before main work',
  ONGOING: 'main work after the sketch',
} as const;
