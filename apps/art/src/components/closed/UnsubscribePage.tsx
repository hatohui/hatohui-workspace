'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { BellOff, CircleAlert, Check } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Skeleton, Spinner, cn } from '@hatohui/ui';
import {
  ApiError,
  getCommissionUnsubscribeInfoQueryKey,
  useCommissionUnsubscribeInfo,
  useResubscribeToCommissionOpenings,
  useUnsubscribeFromCommissionOpenings,
} from '@hatohui/models';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import { HOME_ROUTE } from '@/constants/navigation';

const ALERT_CLASS =
  'flex items-center gap-2 rounded-lg bg-tint-coral px-3.5 py-2.5 text-[14px] text-tint-coral-foreground';

/** Opened from the link in an opening email; one press stops the emails. */
export function UnsubscribePage({ token }: { token: string }) {
  const { t } = useTranslation('art');
  const queryClient = useQueryClient();
  const info = useCommissionUnsubscribeInfo(token, {
    query: { retry: false },
  });
  const stop = useUnsubscribeFromCommissionOpenings();
  const resume = useResubscribeToCommissionOpenings();
  const [failed, setFailed] = useState(false);

  const run = async (action: 'stop' | 'resume') => {
    setFailed(false);
    try {
      if (action === 'stop') await stop.mutateAsync({ token });
      else await resume.mutateAsync({ token });
      await queryClient.invalidateQueries({
        queryKey: getCommissionUnsubscribeInfoQueryKey(token),
      });
    } catch {
      setFailed(true);
    }
  };

  const frame = (children: React.ReactNode) => (
    <div className="mx-auto max-w-[480px] px-4 pt-10 pb-12 sm:px-6">
      <article className={cn(CARD_CLASS, 'space-y-4 p-5 sm:p-6')}>
        {children}
      </article>
    </div>
  );

  if (info.isPending) {
    return frame(
      <div aria-hidden className="space-y-3">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-11 w-40" />
      </div>,
    );
  }

  if (info.isError) {
    const unknown = info.error instanceof ApiError && info.error.status === 404;
    return frame(
      <>
        <h1 className="font-serif text-[28px] leading-tight">
          {unknown ? t('unsubscribe.unknownTitle') : t('unsubscribe.loadError')}
        </h1>
        <p className="text-[15px] text-text-2">
          {unknown ? t('unsubscribe.unknownBody') : t('unsubscribe.retryBody')}
        </p>
        {unknown ? (
          <Link
            href={HOME_ROUTE}
            className={cn(
              OUTLINE_BUTTON_CLASS,
              'inline-flex items-center border',
            )}
          >
            {t('unsubscribe.home')}
          </Link>
        ) : (
          <Button
            type="button"
            onClick={() => void info.refetch()}
            className={OUTLINE_BUTTON_CLASS}
          >
            {t('unsubscribe.tryAgain')}
          </Button>
        )}
      </>,
    );
  }

  const { artistName, email, following } = info.data.data;
  const busy = stop.isPending || resume.isPending;
  const failedNote = failed && (
    <p role="alert" className={ALERT_CLASS}>
      <CircleAlert aria-hidden className="size-4 shrink-0" />
      {t('unsubscribe.failed')}
    </p>
  );

  if (!following) {
    return frame(
      <>
        <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check aria-hidden className="size-5" />
        </span>
        <h1 className="font-serif text-[28px] leading-tight">
          {t('unsubscribe.doneTitle')}
        </h1>
        <p role="status" className="text-[15px] break-words text-text-2">
          {t('unsubscribe.doneBody', { email, artist: artistName })}
        </p>
        {failedNote}
        <Button
          type="button"
          disabled={busy}
          onClick={() => void run('resume')}
          className={OUTLINE_BUTTON_CLASS}
        >
          {resume.isPending && <Spinner aria-hidden className="size-4" />}
          {t('unsubscribe.resume')}
        </Button>
      </>,
    );
  }

  return frame(
    <>
      <h1 className="font-serif text-[28px] leading-tight">
        {t('unsubscribe.title')}
      </h1>
      <p className="text-[15px] break-words text-text-2">
        {t('unsubscribe.body', { email, artist: artistName })}
      </p>
      {failedNote}
      <Button
        type="button"
        disabled={busy}
        onClick={() => void run('stop')}
        className={cn(PRIMARY_BUTTON_CLASS, 'w-full sm:w-auto')}
      >
        {stop.isPending ? (
          <Spinner aria-hidden className="size-4" />
        ) : (
          <BellOff aria-hidden />
        )}
        {stop.isPending ? t('unsubscribe.stopping') : t('unsubscribe.stop')}
      </Button>
    </>,
  );
}
