'use client';

import { ChevronRight, Lock } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionQueueItemDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { QueueProgressMeter } from './QueueProgressMeter';

const CARD_BASE =
  'relative flex min-h-[70px] w-full items-center gap-4 overflow-hidden rounded-lg border border-edge bg-surface px-4 py-3 text-left shadow-card';
const CARD_ACTION =
  'cursor-pointer transition-[background-color,box-shadow] duration-200 ease-out hover:shadow-raised focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none';

export function QueueCard({
  item,
  isMine,
  onSelect,
}: {
  item: CommissionQueueItemDto;
  isMine: boolean;
  onSelect: () => void;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const type = format.type(item.commissionTypeKey, item.commissionTypeLabel);
  const canOpen = isMine || item.isUnlockable;

  const body = (
    <>
      {isMine && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-0.5 bg-primary"
        />
      )}
      <span className="nums w-6 shrink-0 text-center text-xl text-text-2">
        {item.position}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="nums text-[15px] font-semibold tracking-[0.08em]">
            {item.publicCode}
          </span>
          {isMine && (
            <span className="text-[13px] font-semibold text-accent-foreground">
              {t('queue.yours')}
            </span>
          )}
        </span>
        <span className="block truncate text-[13px] text-text-2">
          {type}
          <span aria-hidden> · </span>
          {t('queue.since', { date: format.date(item.queuedAt) })}
        </span>
      </span>
      <QueueProgressMeter
        step={item.progressStep}
        count={item.progressStepCount}
      />
      {isMine ? (
        <ChevronRight className="size-4 shrink-0 text-text-2" aria-hidden />
      ) : (
        item.isUnlockable && (
          <Lock
            className="size-4 shrink-0 text-text-2"
            aria-label={t('queue.locked')}
          />
        )
      )}
    </>
  );

  if (!canOpen) return <div className={CARD_BASE}>{body}</div>;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(CARD_BASE, CARD_ACTION)}
    >
      {body}
    </button>
  );
}
