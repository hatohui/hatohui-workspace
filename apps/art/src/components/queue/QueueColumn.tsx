'use client';

import { useTranslation } from '@hatohui/i18n';
import type { CommissionQueueItemDto } from '@hatohui/models';
import type { QueueColumn as QueueColumnData } from '@/hooks/useCommissionQueue';
import { QueueCard } from './QueueCard';

export function QueueColumn({
  column,
  accessCodeById,
  onSelect,
}: {
  column: QueueColumnData;
  accessCodeById: Map<string, string>;
  onSelect: (item: CommissionQueueItemDto, ownAccessCode?: string) => void;
}) {
  const { t } = useTranslation('art');
  const headingId = `queue-column-${column.stage}`;

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-3 lg:rounded-xl lg:bg-sunken/70 lg:p-3"
    >
      <h2
        id={headingId}
        className="flex items-baseline gap-2 px-1 pt-1 text-[15px] font-semibold"
      >
        {t(`queue.stage.${column.stage}`)}
        <span className="nums font-normal text-text-2">
          {column.items.length}
        </span>
      </h2>
      {column.items.length === 0 ? (
        <p className="px-1 pb-1 text-[13px] text-text-2">
          {t('queue.columnEmpty')}
        </p>
      ) : (
        <ol className="space-y-2">
          {column.items.map((item) => {
            const ownAccessCode = accessCodeById.get(item.id);
            return (
              <li key={item.id}>
                <QueueCard
                  item={item}
                  isMine={Boolean(ownAccessCode)}
                  onSelect={() => onSelect(item, ownAccessCode)}
                />
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
