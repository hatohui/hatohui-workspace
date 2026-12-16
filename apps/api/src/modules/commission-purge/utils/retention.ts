import {
  MIN_COMMISSION_RETENTION_DAYS,
  RETENTION_FALLBACK,
  RETENTION_HARD_MAX,
  RETENTION_STATUSES,
  retentionParamType,
  retentionSettingType,
  type RetentionLimit,
  type RetentionStatus,
} from '@/modules/commission-purge/commission-purge.constants';

export type RetentionLimits = Record<RetentionStatus, RetentionLimit>;
export type RetentionDays = Record<RetentionStatus, number>;

function wholeDays(value: string | undefined): number | null {
  if (value === undefined) return null;
  const days = Number(value);
  return Number.isInteger(days) && days >= MIN_COMMISSION_RETENTION_DAYS
    ? days
    : null;
}

/** System limits per status; a bad or missing parameter falls back. */
export function limitsFrom(params: Map<string, string>): RetentionLimits {
  const limits = {} as RetentionLimits;
  for (const status of RETENTION_STATUSES) {
    const fallback = RETENTION_FALLBACK[status];
    const max = Math.min(
      wholeDays(params.get(retentionParamType(status, 'max'))) ?? fallback.max,
      RETENTION_HARD_MAX,
    );
    const preferred =
      wholeDays(params.get(retentionParamType(status, 'default'))) ??
      fallback.default;
    limits[status] = { default: Math.min(preferred, max), max };
  }
  return limits;
}

/** The artist's value per status, kept inside the limits. */
export function daysFrom(
  settings: Map<string, string>,
  limits: RetentionLimits,
): RetentionDays {
  const days = {} as RetentionDays;
  for (const status of RETENTION_STATUSES) {
    const stored = wholeDays(settings.get(retentionSettingType(status)));
    const limit = limits[status];
    days[status] =
      stored === null ? limit.default : Math.min(stored, limit.max);
  }
  return days;
}
