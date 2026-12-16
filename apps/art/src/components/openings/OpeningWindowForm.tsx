'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import {
  CalendarDays,
  Check,
  CircleAlert,
  Clock,
  Hand,
  Infinity as InfinityIcon,
  LayoutGrid,
  Split,
  Zap,
} from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type {
  CommissionOpeningDto,
  UpsertCommissionOpeningDto,
} from '@hatohui/models';
import { Button, Input, Spinner, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  FIELD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import { useOpeningText } from '@/hooks/useOpeningText';
import {
  OPENING_END_MODES,
  OPENING_SAVED_MS,
  OPENING_SLOTS_MAX,
  OPENING_TITLE_MAX,
  draftFrom,
  draftProblems,
  localDate,
  sameDraft,
  timeZoneCity,
  toOpeningDto,
  usesSlots,
  usesTime,
  type OpeningDraft,
  type OpeningEndMode,
  type OpeningProblem,
} from '@/lib/openings';

const END_MODE_ICONS: Record<OpeningEndMode, ReactNode> = {
  MANUAL: <Hand aria-hidden className="size-4" />,
  SLOT_CAP: <LayoutGrid aria-hidden className="size-4" />,
  TIME_LIMIT: <CalendarDays aria-hidden className="size-4" />,
  SLOT_CAP_OR_TIME: <Split aria-hidden className="size-4" />,
  INDEFINITE: <InfinityIcon aria-hidden className="size-4" />,
};

function Choice({
  name,
  checked,
  icon,
  label,
  onSelect,
  invalid,
  children,
}: {
  name: string;
  checked: boolean;
  icon: ReactNode;
  label: string;
  onSelect: () => void;
  invalid?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-lg border bg-field transition-colors',
        checked
          ? 'border-primary bg-tint-coral/40 dark:bg-tint-coral/60'
          : 'border-control hover:bg-sunken',
        checked && invalid && 'border-destructive',
      )}
    >
      <label className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2.5 has-[:focus-visible]:rounded-lg has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50">
        <input
          type="radio"
          name={name}
          checked={checked}
          onChange={onSelect}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={cn(
            'flex size-5 shrink-0 items-center justify-center rounded-full border-2',
            checked ? 'border-primary' : 'border-control',
          )}
        >
          {checked && <span className="size-2.5 rounded-full bg-primary" />}
        </span>
        <span className={checked ? 'text-primary' : 'text-text-2'}>{icon}</span>
        <span className="text-[15px] font-medium">{label}</span>
      </label>
      {checked && children && (
        <div className="space-y-2 px-4 pb-4 sm:pl-12">{children}</div>
      )}
    </div>
  );
}

function DateTimeFields({
  date,
  time,
  min,
  invalid,
  describedBy,
  dateLabel,
  timeLabel,
  onDate,
  onTime,
}: {
  date: string;
  time: string;
  min: string;
  invalid: boolean;
  describedBy?: string;
  dateLabel: string;
  timeLabel: string;
  onDate: (value: string) => void;
  onTime: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
      <div className="relative min-w-0 sm:w-44">
        <CalendarDays
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-2"
        />
        <Input
          type="date"
          min={min}
          value={date}
          aria-label={dateLabel}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(event) => onDate(event.target.value)}
          className={cn(
            FIELD_CLASS,
            'nums w-full pl-10',
            invalid && 'border-destructive',
          )}
        />
      </div>
      <div className="relative min-w-0 sm:w-36">
        <Clock
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-2"
        />
        <Input
          type="time"
          value={time}
          aria-label={timeLabel}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(event) => onTime(event.target.value)}
          className={cn(
            FIELD_CLASS,
            'nums w-full pl-10',
            invalid && 'border-destructive',
          )}
        />
      </div>
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="flex items-center gap-1.5 text-[14px] text-destructive"
    >
      <CircleAlert aria-hidden className="size-4 shrink-0" />
      {children}
    </p>
  );
}

/** Settings for the window that is taking requests, or a new one. */
export function OpeningWindowForm({
  opening,
  now,
  onSubmit,
  onCancel,
}: {
  opening?: CommissionOpeningDto;
  now: number;
  onSubmit: (dto: UpsertCommissionOpeningDto) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const { t } = useTranslation('art');
  const text = useOpeningText();
  const id = useId();
  const isNew = !opening;
  const isOpen = opening?.status === 'OPEN';

  const [saved, setSaved] = useState(() => draftFrom(opening, now));
  const [draft, setDraft] = useState(saved);
  const [showProblems, setShowProblems] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [city] = useState(timeZoneCity);
  const [clock, setClock] = useState(now);

  const problems = draftProblems(draft, clock, {
    isOpen,
    slotsTaken: opening?.slotsTaken ?? 0,
  });
  const shown = (problem: OpeningProblem) =>
    showProblems && problems.has(problem);
  const isDirty = isNew || !sameDraft(draft, saved);
  const today = localDate(new Date(now));
  const opensLater = !isOpen && draft.opensAt === 'later';
  const showsTimes = opensLater || usesTime(draft.endMode);

  const change = (patch: Partial<OpeningDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setSaveFailed(false);
    setJustSaved(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const stamp = Date.now();
    setClock(stamp);
    const current = draftProblems(draft, stamp, {
      isOpen,
      slotsTaken: opening?.slotsTaken ?? 0,
    });
    if (current.size > 0) {
      setShowProblems(true);
      return;
    }
    setIsSaving(true);
    setSaveFailed(false);
    try {
      await onSubmit(toOpeningDto(draft, { isOpen }));
      setSaved(draft);
      setShowProblems(false);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), OPENING_SAVED_MS);
    } catch {
      setSaveFailed(true);
    } finally {
      setIsSaving(false);
    }
  };

  const slotsError = shown('slots')
    ? t('app.openings.errors.slots', { max: OPENING_SLOTS_MAX })
    : shown('slotsTaken')
      ? t('app.openings.errors.slotsTaken', {
          count: (opening?.slotsTaken ?? 0) + 1,
        })
      : null;
  const closeError = shown('closeTime')
    ? t('app.openings.errors.closeTime')
    : shown('closeBeforeOpen')
      ? t('app.openings.errors.closeBeforeOpen')
      : null;

  const slotsField = (
    <div
      className={cn(
        'nums flex h-11 w-full items-center gap-2 rounded-lg border border-control bg-field px-3 text-[15px] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 sm:w-32',
        slotsError && 'border-destructive',
      )}
    >
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={OPENING_SLOTS_MAX}
        value={draft.slots}
        aria-label={t('app.openings.slotsLabel')}
        aria-invalid={!!slotsError || undefined}
        aria-describedby={slotsError ? `${id}-slots` : undefined}
        onChange={(event) => change({ slots: event.target.value })}
        className="w-full min-w-0 bg-transparent outline-none"
      />
      <span className="shrink-0 text-text-2">{t('app.openings.slots')}</span>
    </div>
  );

  const closeFields = (
    <DateTimeFields
      date={draft.closeDate}
      time={draft.closeTime}
      min={today}
      invalid={!!closeError}
      describedBy={closeError ? `${id}-close` : undefined}
      dateLabel={t('app.openings.closeDate')}
      timeLabel={t('app.openings.closeTime')}
      onDate={(closeDate) => change({ closeDate })}
      onTime={(closeTime) => change({ closeTime })}
    />
  );

  const modeFields = (mode: OpeningEndMode) => {
    if (mode === 'SLOT_CAP') return slotsField;
    if (mode === 'TIME_LIMIT') return closeFields;
    if (mode === 'SLOT_CAP_OR_TIME') {
      return (
        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {slotsField}
          <span className="text-[14px] text-text-2">
            {t('app.openings.or')}
          </span>
          {closeFields}
        </div>
      );
    }
    return null;
  };

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      aria-labelledby={`${id}-title`}
      className={cn(CARD_CLASS, 'space-y-6 p-5 sm:p-7')}
    >
      <h2 id={`${id}-title`} className="text-[18px] font-semibold">
        {isNew ? t('app.openings.newWindow') : t('app.openings.settings')}
      </h2>

      <div className="space-y-2">
        <label htmlFor={`${id}-name`} className="text-[14px] font-semibold">
          {t('app.openings.titleLabel')}
        </label>
        <Input
          id={`${id}-name`}
          value={draft.title}
          maxLength={OPENING_TITLE_MAX}
          placeholder={t('app.openings.titlePlaceholder')}
          onChange={(event) => change({ title: event.target.value })}
          className={FIELD_CLASS}
        />
      </div>

      <fieldset className="space-y-2 border-t border-edge pt-5">
        <legend className="float-left mb-2 w-full text-[14px] font-semibold">
          {t('app.openings.opens')}
        </legend>
        {isOpen ? (
          <p className="clear-both text-[15px] text-text-2">
            {t('app.openings.openedAt', { when: text.when(opening.openedAt) })}
          </p>
        ) : (
          <div className="clear-both space-y-2">
            <Choice
              name={`${id}-opens`}
              checked={draft.opensAt === 'now'}
              icon={<Zap aria-hidden className="size-4" />}
              label={t('app.openings.opensNow')}
              onSelect={() => change({ opensAt: 'now' })}
            />
            <Choice
              name={`${id}-opens`}
              checked={draft.opensAt === 'later'}
              icon={<CalendarDays aria-hidden className="size-4" />}
              label={t('app.openings.atSetTime')}
              invalid={shown('openTime')}
              onSelect={() => change({ opensAt: 'later' })}
            >
              <DateTimeFields
                date={draft.openDate}
                time={draft.openTime}
                min={today}
                invalid={shown('openTime')}
                describedBy={shown('openTime') ? `${id}-open` : undefined}
                dateLabel={t('app.openings.openDate')}
                timeLabel={t('app.openings.openTime')}
                onDate={(openDate) => change({ openDate })}
                onTime={(openTime) => change({ openTime })}
              />
              {shown('openTime') && (
                <FieldError id={`${id}-open`}>
                  {t('app.openings.errors.openTime')}
                </FieldError>
              )}
            </Choice>
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-2 border-t border-edge pt-5">
        <legend className="float-left mb-2 w-full text-[14px] font-semibold">
          {t('app.openings.closesLabel')}
        </legend>
        <div className="clear-both space-y-2">
          {OPENING_END_MODES.map((mode) => {
            const fields = modeFields(mode);
            const isChosen = draft.endMode === mode;
            const invalid =
              isChosen &&
              ((usesSlots(mode) && !!slotsError) ||
                (usesTime(mode) && !!closeError));
            return (
              <Choice
                key={mode}
                name={`${id}-closes`}
                checked={isChosen}
                icon={END_MODE_ICONS[mode]}
                label={t(`app.openings.mode.${mode}`)}
                invalid={invalid}
                onSelect={() => change({ endMode: mode })}
              >
                {fields && (
                  <>
                    {fields}
                    {usesSlots(mode) && slotsError && (
                      <FieldError id={`${id}-slots`}>{slotsError}</FieldError>
                    )}
                    {usesTime(mode) && closeError && (
                      <FieldError id={`${id}-close`}>{closeError}</FieldError>
                    )}
                  </>
                )}
              </Choice>
            );
          })}
        </div>
        {showsTimes && city && (
          <p className="text-[14px] text-text-2">
            {t('app.openings.timeZone', { city })}
          </p>
        )}
      </fieldset>

      {saveFailed && (
        <p role="alert" className="text-[14px] text-destructive">
          {t('app.openings.saveFailed')}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className={OUTLINE_BUTTON_CLASS}
          >
            {t('app.openings.cancel')}
          </Button>
        )}
        <Button
          type="submit"
          disabled={isSaving || (!isNew && !isDirty)}
          aria-live="polite"
          className={PRIMARY_BUTTON_CLASS}
        >
          {isSaving ? (
            <Spinner className="size-4" />
          ) : (
            <Check aria-hidden className="size-4" />
          )}
          {isSaving
            ? t('app.openings.saving')
            : justSaved
              ? t('app.openings.saved')
              : isNew
                ? opensLater
                  ? t('app.openings.scheduleWindow')
                  : t('app.openings.openWindow')
                : t('app.openings.save')}
        </Button>
      </div>
    </form>
  );
}
