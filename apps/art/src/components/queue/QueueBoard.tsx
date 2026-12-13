'use client';

import { useTranslation } from '@hatohui/i18n';
import type { CommissionQueueItemDto } from '@hatohui/models';
import { Button, Skeleton, cn } from '@hatohui/ui';
import { CARD_CLASS, OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { QUEUE_COLUMN_ORDER } from '@/constants/queue';
import type { useCommissionQueue } from '@/hooks/useCommissionQueue';
import { LoadingRegion } from '@/components/shared/skeletons/LoadingRegion';
import { QueueColumn } from './QueueColumn';

const SKELETON_CARDS = [3, 2, 2];

export function QueueBoard({
  queue,
  accessCodeById,
  onSelect,
}: {
  queue: ReturnType<typeof useCommissionQueue>;
  accessCodeById: Map<string, string>;
  onSelect: (item: CommissionQueueItemDto, ownAccessCode?: string) => void;
}) {
  const { t } = useTranslation('art');

  if (queue.isLoading) return <QueueBoardSkeleton />;

  if (queue.isError)
    return (
      <div
        role="alert"
        className={cn(CARD_CLASS, 'flex flex-col items-start gap-3 p-6')}
      >
        <p className="text-[15px]">{t('queue.loadFailed')}</p>
        <Button
          type="button"
          variant="outline"
          className={OUTLINE_BUTTON_CLASS}
          onClick={queue.retry}
        >
          {t('common:retry')}
        </Button>
      </div>
    );

  if (queue.items.length === 0)
    return (
      <div className={cn(CARD_CLASS, 'px-6 py-12 text-center')}>
        <p className="text-[15px] text-text-2">{t('queue.empty')}</p>
      </div>
    );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:items-start lg:gap-5">
      {queue.columns.map((column) => (
        <QueueColumn
          key={column.stage}
          column={column}
          accessCodeById={accessCodeById}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

function QueueBoardSkeleton() {
  return (
    <LoadingRegion>
      <QueueColumnsSkeleton />
    </LoadingRegion>
  );
}

/** Placeholder columns, without their own loading announcement. */
export function QueueColumnsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:items-start lg:gap-5">
      {QUEUE_COLUMN_ORDER.map((stage, column) => (
        <div
          key={stage}
          className="space-y-3 lg:rounded-xl lg:bg-column lg:p-3"
        >
          <Skeleton className="mx-1 mt-1 h-5 w-28" />
          {Array.from({ length: SKELETON_CARDS[column] }).map((_, index) => (
            <Skeleton key={index} className="h-[70px] rounded-lg" />
          ))}
        </div>
      ))}
    </div>
  );
}
