import {
  CommissionOpeningEndMode,
  CommissionOpeningStatus,
  CommissionStatus,
} from '@prisma/client';

/// A commission counts against a slot cap once it's past triage — pending
/// submissions haven't taken a slot yet, and declined/cancelled ones gave
/// theirs back.
export const SLOT_TAKEN_STATUSES: CommissionStatus[] = [
  CommissionStatus.ACCEPTED,
  CommissionStatus.IN_PROGRESS,
  CommissionStatus.NOT_YET_STARTED,
  CommissionStatus.QUEUED,
  CommissionStatus.SKETCH,
  CommissionStatus.CONFIRMED,
  CommissionStatus.ONGOING,
  CommissionStatus.COMPLETED,
];

export const ACTIVE_STATUSES: CommissionOpeningStatus[] = [
  CommissionOpeningStatus.SCHEDULED,
  CommissionOpeningStatus.OPEN,
];

/// Close modes that end once enough slots are taken
export const SLOT_END_MODES: CommissionOpeningEndMode[] = [
  CommissionOpeningEndMode.SLOT_CAP,
  CommissionOpeningEndMode.SLOT_CAP_OR_TIME,
];

/// Close modes that end at closesAt
export const TIME_END_MODES: CommissionOpeningEndMode[] = [
  CommissionOpeningEndMode.TIME_LIMIT,
  CommissionOpeningEndMode.SLOT_CAP_OR_TIME,
];

export const DECLINED_AT_CLOSE_NOTE = 'Declined when the opening closed';

export const OPENING_TITLE_MAX = 120;
