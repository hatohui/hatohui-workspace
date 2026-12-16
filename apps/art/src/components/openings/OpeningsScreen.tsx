'use client';

import { useState } from 'react';
import { CircleAlert, RotateCcw } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Skeleton, cn, useToast } from '@hatohui/ui';
import { CARD_CLASS, OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { useOpeningsPage } from '@/hooks/useOpeningsPage';
import { OpeningCloseConfirm } from './OpeningCloseConfirm';
import { OpeningEndedHero, OpeningHero } from './OpeningHero';
import { OpeningsClosedCard } from './OpeningsClosedCard';
import { OpeningWindowForm } from './OpeningWindowForm';
import { PastWindows } from './PastWindows';

function OpeningsLoading() {
  return (
    <div aria-busy className="space-y-6">
      <Skeleton className="h-36 w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-[28rem] rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </div>
  );
}

/** Opening and closing commission windows, and the ones that came before. */
export function OpeningsScreen() {
  const { t } = useTranslation('art');
  const toast = useToast();
  const page = useOpeningsPage();
  const [now] = useState(() => Date.now());
  const [isCreating, setIsCreating] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [closeFailed, setCloseFailed] = useState(false);

  const { active, past } = page;
  const last = past[0];
  const endedByItself =
    !!last && (last.closeReason === 'SLOTS' || last.closeReason === 'TIME');

  const confirmClose = async () => {
    if (!active) return;
    setCloseFailed(false);
    try {
      await page.close(active.id);
      setIsConfirming(false);
    } catch {
      setCloseFailed(true);
    }
  };

  const openNow = async () => {
    if (!active) return;
    try {
      await page.openNow(active.id);
    } catch {
      toast.error(t('app.openings.actionFailed'));
    }
  };

  const body = () => {
    if (page.isLoading) return <OpeningsLoading />;
    if (page.isError) {
      return (
        <section
          className={cn(
            CARD_CLASS,
            'flex flex-col items-center gap-3 px-6 py-10 text-center',
          )}
        >
          <CircleAlert aria-hidden className="size-6 text-primary" />
          <h2 className="text-[17px] font-semibold">
            {t('app.openings.loadError')}
          </h2>
          <Button
            type="button"
            variant="outline"
            onClick={() => void page.retry()}
            className={OUTLINE_BUTTON_CLASS}
          >
            <RotateCcw aria-hidden className="size-4" />
            {t('app.openings.tryAgain')}
          </Button>
        </section>
      );
    }

    const form = active ? (
      <OpeningWindowForm
        key={`${active.id}-${active.status}`}
        opening={active}
        now={now}
        onSubmit={(dto) => page.update(active.id, dto)}
      />
    ) : isCreating ? (
      <OpeningWindowForm
        now={now}
        onSubmit={async (dto) => {
          await page.create(dto);
          setIsCreating(false);
        }}
        onCancel={() => setIsCreating(false)}
      />
    ) : null;

    const startNew = () => setIsCreating(true);

    return (
      <div className="space-y-6">
        {active ? (
          <OpeningHero
            opening={active}
            now={now}
            isBusy={page.isOpening || page.isClosing}
            onClose={() => {
              setCloseFailed(false);
              setIsConfirming(true);
            }}
            onOpenNow={() => void openNow()}
          />
        ) : isCreating ? null : endedByItself ? (
          <OpeningEndedHero opening={last} onNew={startNew} />
        ) : (
          <OpeningsClosedCard last={last} onNew={startNew} />
        )}

        {(form || past.length > 0) && (
          <div
            className={cn(
              'grid grid-cols-1 items-start gap-6',
              form && past.length > 0 && 'lg:grid-cols-[minmax(0,1fr)_22rem]',
              !form && 'max-w-2xl',
            )}
          >
            {form}
            {past.length > 0 && <PastWindows items={past} />}
          </div>
        )}

        {active && (
          <OpeningCloseConfirm
            opening={active}
            open={isConfirming}
            declineEmailOn={page.declineEmailOn}
            isClosing={page.isClosing}
            closeFailed={closeFailed}
            onOpenChange={setIsConfirming}
            onConfirm={() => void confirmClose()}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-[28px] leading-tight sm:text-[32px]">
        {t('app.openings.title')}
      </h1>
      {body()}
    </div>
  );
}
