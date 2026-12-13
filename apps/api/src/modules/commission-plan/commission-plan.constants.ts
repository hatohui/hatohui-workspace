import { CommissionStatus } from '@prisma/client';

/** Orders that may start work: taken, and not finished or turned down. */
export const PLAN_STARTABLE_STATUSES: CommissionStatus[] = [
  CommissionStatus.ACCEPTED,
  CommissionStatus.IN_PROGRESS,
  CommissionStatus.NOT_YET_STARTED,
  CommissionStatus.QUEUED,
  CommissionStatus.SKETCH,
  CommissionStatus.CONFIRMED,
  CommissionStatus.ONGOING,
];

/** Orders whose stages and payments the artist may still change. */
export const PLAN_EDITABLE_STATUSES: CommissionStatus[] = [
  ...PLAN_STARTABLE_STATUSES,
  CommissionStatus.COMPLETED,
];

export const PLAN_LIMITS = {
  stages: 20,
  label: 60,
  note: 200,
} as const;
