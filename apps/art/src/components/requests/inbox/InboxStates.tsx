'use client';

import { useState } from 'react';
import { Check, Inbox, Link2, RotateCw, SearchX, WifiOff } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Skeleton, cn } from '@hatohui/ui';
import { CARD_CLASS, OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { COMMISSION_ROUTE } from '@/constants/navigation';
import { StateCard } from '@/components/shared/StateCard';
import type { InboxTab } from '@/lib/requests-inbox';

const COPIED_MS = 2_000;

export function InboxLoading({ rows = 3 }: { rows?: number }) {
  const { t } = useTranslation('art');
  return (
    <div className="space-y-3" role="status" aria-busy>
      <span className="sr-only">{t('app.inbox.loading')}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className={cn(CARD_CLASS, 'flex gap-4 p-4 sm:gap-5 sm:p-5')}
        >
          <Skeleton className="size-24 shrink-0 rounded-lg sm:h-40 sm:w-[120px]" />
          <div className="flex-1 space-y-3 py-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-4 w-72 max-w-full" />
            <Skeleton className="hidden h-11 w-full max-w-md sm:block" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function InboxError({
  onRetry,
  isRetrying,
}: {
  onRetry: () => void;
  isRetrying: boolean;
}) {
  const { t } = useTranslation('art');
  return (
    <StateCard
      icon={<WifiOff className="size-5" aria-hidden />}
      title={t('app.inbox.error.title')}
      body={t('app.inbox.error.body')}
      action={
        <Button
          variant="outline"
          className={OUTLINE_BUTTON_CLASS}
          onClick={onRetry}
          disabled={isRetrying}
        >
          <RotateCw className={cn(isRetrying && 'animate-spin')} aria-hidden />
          {t('app.inbox.error.retry')}
        </Button>
      }
    />
  );
}

export function InboxSearchEmpty({
  query,
  onClear,
}: {
  query: string;
  onClear: () => void;
}) {
  const { t } = useTranslation('art');
  return (
    <StateCard
      icon={<SearchX className="size-5" aria-hidden />}
      title={t('app.inbox.search.none', { query })}
      action={
        <Button
          variant="outline"
          className={OUTLINE_BUTTON_CLASS}
          onClick={onClear}
        >
          {t('app.inbox.search.clear')}
        </Button>
      }
    />
  );
}

export function InboxEmpty({ tab }: { tab: InboxTab }) {
  const { t } = useTranslation('art');
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${COMMISSION_ROUTE}`,
      );
      setCopy('copied');
    } catch {
      setCopy('failed');
    }
    setTimeout(() => setCopy('idle'), COPIED_MS);
  };

  return (
    <StateCard
      icon={<Inbox className="size-5" aria-hidden />}
      title={t(`app.inbox.empty.${tab}`)}
      action={
        tab === 'pending' ? (
          <div className="flex flex-col items-center gap-2">
            <Button
              variant="outline"
              className={OUTLINE_BUTTON_CLASS}
              onClick={() => void copyLink()}
            >
              {copy === 'copied' ? (
                <Check aria-hidden />
              ) : (
                <Link2 aria-hidden />
              )}
              {copy === 'copied'
                ? t('app.inbox.empty.copied')
                : t('app.inbox.empty.copyLink')}
            </Button>
            <p role="status" className="min-h-5 text-[14px] text-text-2">
              {copy === 'failed' ? t('app.inbox.empty.copyFailed') : ''}
            </p>
          </div>
        ) : undefined
      }
    />
  );
}
