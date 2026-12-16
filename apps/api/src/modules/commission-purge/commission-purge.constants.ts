import { CommissionStatus } from '@prisma/client';

export const RETENTION_STATUSES = [
  CommissionStatus.COMPLETED,
  CommissionStatus.CANCELLED,
  CommissionStatus.DECLINED,
] as const;

export type RetentionStatus = (typeof RETENTION_STATUSES)[number];

export interface RetentionLimit {
  default: number;
  max: number;
}

/** Used when a system parameter is missing or not a whole number above 0. */
export const RETENTION_FALLBACK: Record<RetentionStatus, RetentionLimit> = {
  COMPLETED: { default: 30, max: 365 },
  CANCELLED: { default: 30, max: 365 },
  DECLINED: { default: 7, max: 90 },
};

export const MIN_COMMISSION_RETENTION_DAYS = 1;
/** Upper bound no system parameter can raise past. */
export const RETENTION_HARD_MAX = 3650;

export const RETENTION_PARAM_PREFIX = 'art.commission.retention.';

export function retentionParamType(
  status: RetentionStatus,
  kind: keyof RetentionLimit,
): string {
  return `${RETENTION_PARAM_PREFIX}${status.toLowerCase()}.${kind}`;
}

export function retentionSettingType(status: RetentionStatus): string {
  return `${RETENTION_PARAM_PREFIX}${status.toLowerCase()}`;
}

export function isRetentionStatus(
  status: CommissionStatus,
): status is RetentionStatus {
  return (RETENTION_STATUSES as readonly CommissionStatus[]).includes(status);
}
