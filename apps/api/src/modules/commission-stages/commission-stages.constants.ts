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

export const STARTER_PAYMENTS = [
  { stageKey: 'sketch', amount: 50 },
  { stageKey: DELIVERY_STAGE_KEY, amount: 50 },
] as const;
