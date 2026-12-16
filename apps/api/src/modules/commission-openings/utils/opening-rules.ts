import {
  CommissionOpeningEndMode,
  CommissionOpeningStatus,
} from '@prisma/client';
import {
  SLOT_END_MODES,
  TIME_END_MODES,
} from '@/modules/commission-openings/commission-openings.constants';

export interface OpeningRulesInput {
  endMode: CommissionOpeningEndMode;
  slotCap?: number | null;
  closesAt?: string | null;
  scheduledAt?: string | null;
}

/** Why these open and close settings can't be saved, or null when they can.
 * `slotsTaken` is for an opening that is already taking requests: its cap
 * can't drop to what is already taken, or saving would close it. */
export function openingRulesProblem(
  dto: OpeningRulesInput,
  now: Date,
  slotsTaken = 0,
): string | null {
  const usesSlots = SLOT_END_MODES.includes(dto.endMode);
  const usesTime = TIME_END_MODES.includes(dto.endMode);

  if (usesSlots && !dto.slotCap) {
    return 'slotCap is required for this close mode';
  }
  if (!usesSlots && dto.slotCap != null) {
    return 'slotCap only applies to the slot close modes';
  }
  if (usesSlots && dto.slotCap != null && dto.slotCap <= slotsTaken) {
    return `slotCap must be more than the ${slotsTaken} slots already taken`;
  }

  if (usesTime && !dto.closesAt) {
    return 'closesAt is required for this close mode';
  }
  if (!usesTime && dto.closesAt) {
    return 'closesAt only applies to the time close modes';
  }
  if (usesTime && dto.closesAt) {
    const closesAt = new Date(dto.closesAt).getTime();
    if (closesAt <= now.getTime()) return 'closesAt must be in the future';
    if (dto.scheduledAt && closesAt <= new Date(dto.scheduledAt).getTime()) {
      return 'closesAt must be after the opening time';
    }
  }
  return null;
}

interface OpeningTimes {
  status: CommissionOpeningStatus;
  endMode: CommissionOpeningEndMode;
  scheduledAt: Date | null;
  closesAt: Date | null;
}

export function isDueToOpen(opening: OpeningTimes, now: Date): boolean {
  return (
    opening.status === CommissionOpeningStatus.SCHEDULED &&
    !!opening.scheduledAt &&
    opening.scheduledAt.getTime() <= now.getTime()
  );
}

export function isDueToClose(opening: OpeningTimes, now: Date): boolean {
  return (
    opening.status === CommissionOpeningStatus.OPEN &&
    TIME_END_MODES.includes(opening.endMode) &&
    !!opening.closesAt &&
    opening.closesAt.getTime() <= now.getTime()
  );
}
