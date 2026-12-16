import type {
  CommissionOpeningDto,
  UpsertCommissionOpeningDto,
} from '@hatohui/models';

export type OpeningEndMode = UpsertCommissionOpeningDto['endMode'];

/** Close modes in the order the editor lists them. */
export const OPENING_END_MODES: OpeningEndMode[] = [
  'MANUAL',
  'SLOT_CAP',
  'TIME_LIMIT',
  'SLOT_CAP_OR_TIME',
  'INDEFINITE',
];

export const OPENING_TITLE_MAX = 120;
export const OPENING_SLOTS_MAX = 999;
/** How long "Saved" stays on the save button. */
export const OPENING_SAVED_MS = 2500;

export const usesSlots = (mode: OpeningEndMode) =>
  mode === 'SLOT_CAP' || mode === 'SLOT_CAP_OR_TIME';
export const usesTime = (mode: OpeningEndMode) =>
  mode === 'TIME_LIMIT' || mode === 'SLOT_CAP_OR_TIME';

export interface OpeningDraft {
  title: string;
  opensAt: 'now' | 'later';
  openDate: string;
  openTime: string;
  endMode: OpeningEndMode;
  slots: string;
  closeDate: string;
  closeTime: string;
}

export type OpeningProblem =
  'slots' | 'slotsTaken' | 'openTime' | 'closeTime' | 'closeBeforeOpen';

const pad = (value: number) => String(value).padStart(2, '0');

/** "2026-12-20" in the viewer's own time zone. */
export function localDate(value: Date): string {
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

/** "18:00" in the viewer's own time zone. */
export function localTime(value: Date): string {
  return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

/** A date and time picked in the viewer's own time zone, or null if unset. */
export function fromLocal(date: string, time: string): Date | null {
  if (!date || !time) return null;
  const value = new Date(`${date}T${time}`);
  return Number.isNaN(value.getTime()) ? null : value;
}

/** The city of the viewer's time zone, e.g. "Kuala Lumpur". */
export function timeZoneCity(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  return (zone.split('/').pop() ?? zone).replaceAll('_', ' ');
}

/** The editor's starting values: the opening's own, or a fresh window. */
export function draftFrom(
  opening: CommissionOpeningDto | undefined,
  now: number,
): OpeningDraft {
  const inAWeek = new Date(now + 7 * 24 * 60 * 60 * 1000);
  inAWeek.setHours(18, 0, 0, 0);
  const tomorrow = new Date(now + 24 * 60 * 60 * 1000);
  tomorrow.setHours(10, 0, 0, 0);

  const opensAt = opening?.scheduledAt ? new Date(opening.scheduledAt) : null;
  const closesAt = opening?.closesAt ? new Date(opening.closesAt) : null;

  return {
    title: opening?.postTitle ?? '',
    opensAt: opening?.status === 'SCHEDULED' && opensAt ? 'later' : 'now',
    openDate: localDate(opensAt ?? tomorrow),
    openTime: localTime(opensAt ?? tomorrow),
    endMode: opening?.endMode ?? 'MANUAL',
    slots: opening?.slotCap != null ? String(opening.slotCap) : '5',
    closeDate: localDate(closesAt ?? inAWeek),
    closeTime: localTime(closesAt ?? inAWeek),
  };
}

/** What stops this draft from saving. `slotsTaken` applies to an opening
 * that is already taking requests: its cap has to stay above them. */
export function draftProblems(
  draft: OpeningDraft,
  now: number,
  options: { isOpen: boolean; slotsTaken: number },
): Set<OpeningProblem> {
  const problems = new Set<OpeningProblem>();
  const opensLater = !options.isOpen && draft.opensAt === 'later';
  const opensAt = opensLater ? fromLocal(draft.openDate, draft.openTime) : null;

  if (opensLater && (!opensAt || opensAt.getTime() <= now)) {
    problems.add('openTime');
  }

  if (usesSlots(draft.endMode)) {
    const slots = Number(draft.slots);
    if (!Number.isInteger(slots) || slots < 1 || slots > OPENING_SLOTS_MAX) {
      problems.add('slots');
    } else if (options.isOpen && slots <= options.slotsTaken) {
      problems.add('slotsTaken');
    }
  }

  if (usesTime(draft.endMode)) {
    const closesAt = fromLocal(draft.closeDate, draft.closeTime);
    if (!closesAt || closesAt.getTime() <= now) {
      problems.add('closeTime');
    } else if (opensAt && closesAt.getTime() <= opensAt.getTime()) {
      problems.add('closeBeforeOpen');
    }
  }
  return problems;
}

export function toOpeningDto(
  draft: OpeningDraft,
  options: { isOpen: boolean },
): UpsertCommissionOpeningDto {
  const opensAt =
    !options.isOpen && draft.opensAt === 'later'
      ? fromLocal(draft.openDate, draft.openTime)
      : null;
  const closesAt = usesTime(draft.endMode)
    ? fromLocal(draft.closeDate, draft.closeTime)
    : null;
  return {
    endMode: draft.endMode,
    postTitle: draft.title.trim() || undefined,
    scheduledAt: opensAt?.toISOString(),
    slotCap: usesSlots(draft.endMode) ? Number(draft.slots) : undefined,
    closesAt: closesAt?.toISOString(),
  };
}

export function sameDraft(a: OpeningDraft, b: OpeningDraft): boolean {
  return (Object.keys(a) as (keyof OpeningDraft)[]).every(
    (key) => a[key] === b[key],
  );
}

export const isActive = (opening: CommissionOpeningDto) =>
  opening.status === 'OPEN' || opening.status === 'SCHEDULED';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from now until `iso`, at least 1 while it is still ahead. */
export function daysUntil(iso: string, now: number): number {
  return Math.max(1, Math.ceil((new Date(iso).getTime() - now) / DAY_MS));
}
