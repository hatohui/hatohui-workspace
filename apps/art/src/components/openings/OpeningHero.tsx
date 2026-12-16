'use client';

import { CalendarPlus, Lock, Zap } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionOpeningDto } from '@hatohui/models';
import { Button, Spinner, cn } from '@hatohui/ui';
import { PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import { useOpeningText } from '@/hooks/useOpeningText';
import { daysUntil } from '@/lib/openings';

const NIGHT_BUTTON_CLASS =
  'h-11 rounded-lg border-0 bg-night-foreground/10 px-5 text-[15px] font-semibold text-night-foreground shadow-none hover:bg-night-foreground/15 hover:text-night-foreground has-[>svg]:px-5';

/** Above this many slots the meter is one bar, not a segment per slot. */
const MAX_SEGMENTS = 12;

function SlotMeter({ taken, cap }: { taken: number; cap: number }) {
  if (cap > MAX_SEGMENTS) {
    return (
      <div aria-hidden className="h-1 w-full rounded-full bg-meter-off">
        <div
          className="h-1 rounded-full bg-night-accent"
          style={{ width: `${Math.min(100, (taken / cap) * 100)}%` }}
        />
      </div>
    );
  }
  return (
    <div aria-hidden className="flex gap-1">
      {Array.from({ length: cap }, (_, index) => (
        <span
          key={index}
          className={cn(
            'h-1 flex-1 rounded-full',
            index < taken ? 'bg-night-accent' : 'bg-night-foreground/15',
          )}
        />
      ))}
    </div>
  );
}

function Eyebrow({ text, live }: { text: string; live: boolean }) {
  return (
    <p
      className={cn(
        'flex items-center gap-2 text-[12px] font-semibold tracking-wide uppercase',
        live ? 'text-night-accent' : 'text-night-muted',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'size-1.5 rounded-full',
          live ? 'bg-night-accent' : 'bg-night-muted',
        )}
      />
      {text}
    </p>
  );
}

/** The dark band for the window that is open or about to open. */
export function OpeningHero({
  opening,
  now,
  isBusy,
  onClose,
  onOpenNow,
}: {
  opening: CommissionOpeningDto;
  now: number;
  isBusy: boolean;
  onClose: () => void;
  onOpenNow: () => void;
}) {
  const { t } = useTranslation('art');
  const text = useOpeningText();
  const isOpen = opening.status === 'OPEN';
  const taken = opening.slotsTaken;
  const waiting = opening.pendingCount;

  const facts = [
    waiting > 0 ? t('app.openings.waiting', { count: waiting }) : null,
    isOpen && opening.closesAt
      ? t('app.openings.daysLeft', {
          count: daysUntil(opening.closesAt, now),
        })
      : null,
  ].filter(Boolean);

  return (
    <section
      aria-label={text.title(opening)}
      className="grid grid-cols-1 gap-5 rounded-xl bg-night px-5 py-6 text-night-foreground sm:px-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-8"
    >
      <div className="min-w-0 space-y-1.5">
        <Eyebrow
          live={isOpen}
          text={
            isOpen
              ? t('app.openings.openSince', {
                  date: text.day(opening.openedAt),
                })
              : t('app.openings.opensOn', {
                  date: text.when(opening.scheduledAt),
                })
          }
        />
        <h2 className="text-[20px] leading-snug font-semibold sm:text-[22px]">
          {text.title(opening)}
        </h2>
        <p className="text-[15px] text-night-muted">{text.closes(opening)}</p>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-8">
        {isOpen && (
          <div className="min-w-0 space-y-2 md:w-64">
            {opening.slotCap ? (
              <>
                <p className="nums flex items-baseline gap-2">
                  <span className="text-[28px] leading-none font-semibold">
                    {taken}
                  </span>
                  <span className="text-[15px] text-night-muted">
                    {t('app.openings.ofSlots', { cap: opening.slotCap })}
                  </span>
                </p>
                <SlotMeter taken={taken} cap={opening.slotCap} />
              </>
            ) : (
              <p className="nums text-[15px] text-night-muted">
                {t('app.openings.taken', { count: taken })}
              </p>
            )}
            {facts.length > 0 && (
              <p className="nums text-[14px] text-night-muted">
                {facts.join(' · ')}
              </p>
            )}
          </div>
        )}
        {!isOpen && opening.scheduledAt && (
          <p className="nums text-[14px] text-night-muted">
            {t('app.openings.startsIn', {
              count: daysUntil(opening.scheduledAt, now),
            })}
          </p>
        )}

        <Button
          type="button"
          disabled={isBusy}
          onClick={isOpen ? onClose : onOpenNow}
          className={cn(NIGHT_BUTTON_CLASS, 'w-full md:w-auto')}
        >
          {isBusy ? (
            <Spinner className="size-4" />
          ) : isOpen ? (
            <Lock aria-hidden className="size-4" />
          ) : (
            <Zap aria-hidden className="size-4" />
          )}
          {isOpen ? t('app.openings.closeNow') : t('app.openings.openNow')}
        </Button>
      </div>
    </section>
  );
}

/** The dark band for a window that closed by itself: slots or time ran out. */
export function OpeningEndedHero({
  opening,
  onNew,
}: {
  opening: CommissionOpeningDto;
  onNew: () => void;
}) {
  const { t } = useTranslation('art');
  const text = useOpeningText();

  return (
    <section
      aria-label={text.title(opening)}
      className="grid grid-cols-1 gap-5 rounded-xl bg-night px-5 py-6 text-night-foreground sm:px-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-8"
    >
      <div className="min-w-0 space-y-1.5">
        <Eyebrow
          live={false}
          text={t('app.openings.closedOn', {
            date: text.day(opening.closedAt),
          })}
        />
        <h2 className="text-[20px] leading-snug font-semibold sm:text-[22px]">
          {text.title(opening)}
        </h2>
        <p className="text-[15px] text-night-muted">{text.ended(opening)}</p>
      </div>
      <Button
        type="button"
        onClick={onNew}
        className={cn(PRIMARY_BUTTON_CLASS, 'w-full md:w-auto')}
      >
        <CalendarPlus aria-hidden className="size-4" />
        {t('app.openings.openNew')}
      </Button>
    </section>
  );
}
