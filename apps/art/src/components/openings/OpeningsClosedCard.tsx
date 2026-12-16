'use client';

import { CalendarDays, CalendarPlus } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionOpeningDto } from '@hatohui/models';
import { Button, cn } from '@hatohui/ui';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import { useOpeningText } from '@/hooks/useOpeningText';

/** Nothing open: the last window, if any, and the way to open the next. */
export function OpeningsClosedCard({
  last,
  onNew,
}: {
  last: CommissionOpeningDto | undefined;
  onNew: () => void;
}) {
  const { t } = useTranslation('art');
  const text = useOpeningText();

  return (
    <section
      className={cn(
        CARD_CLASS,
        'flex flex-col items-center gap-3 px-6 py-10 text-center',
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-tint-coral text-tint-coral-foreground">
        <CalendarDays aria-hidden className="size-5" />
      </span>
      <h2 className="text-[18px] font-semibold">{t('app.openings.closed')}</h2>
      {last && (
        <p className="text-[15px] text-text-2">
          {t('app.openings.lastWindow', {
            name: text.title(last),
            date: text.day(last.closedAt),
          })}
        </p>
      )}
      <Button
        type="button"
        onClick={onNew}
        className={cn(PRIMARY_BUTTON_CLASS, 'mt-1')}
      >
        <CalendarPlus aria-hidden className="size-4" />
        {t('app.openings.openWindowCta')}
      </Button>
    </section>
  );
}
