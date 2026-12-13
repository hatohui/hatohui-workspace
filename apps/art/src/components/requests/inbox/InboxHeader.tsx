'use client';

import { Settings2 } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Skeleton, cn } from '@hatohui/ui';
import { useOpeningBar } from '@/hooks/useOpeningBar';
import { OpeningOptionsSheet } from '@/components/commission/opening/OpeningOptionsSheet';

const DOT_CLASS = {
  OPEN: 'bg-primary',
  SCHEDULED: 'bg-meter-off',
  CLOSED: 'bg-meter-off',
} as const;

export function InboxHeader() {
  const { t } = useTranslation('art');
  const bar = useOpeningBar();

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <h1 className="font-serif text-[28px] leading-tight sm:text-[32px]">
        {t('app.inbox.title')}
      </h1>
      {bar.isLoading ? (
        <Skeleton className="h-11 w-56 rounded-full" />
      ) : (
        <div className="flex min-h-11 items-center gap-1 rounded-full bg-surface py-1 pr-1 pl-4 shadow-card">
          <span
            className={cn('size-2 rounded-full', DOT_CLASS[bar.status])}
            aria-hidden
          />
          <span className="ml-1 text-[14px] font-semibold">
            {t(`commission.admin.opening.status.${bar.status}`)}
          </span>
          {bar.slots && (
            <span className="nums ml-1.5 text-[14px] text-text-2">
              {bar.slots}
            </span>
          )}
          <button
            type="button"
            onClick={() => bar.setIsOptionsOpen(true)}
            aria-label={t('app.inbox.opening.options')}
            className="ml-1 flex size-9 items-center justify-center rounded-full text-text-2 transition-colors hover:bg-sunken hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Settings2 className="size-4" aria-hidden />
          </button>
        </div>
      )}
      <OpeningOptionsSheet bar={bar} />
    </header>
  );
}
