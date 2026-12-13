'use client';

import { Skeleton } from '@hatohui/ui';
import { COMMISSION_KANBAN_COLUMNS } from '@/constants/commission';
import { LoadingRegion } from '@/components/shared/skeletons/LoadingRegion';

const CARDS_PER_COLUMN = [3, 2, 2, 1, 1, 1];

export function KanbanBoardSkeleton() {
  return (
    <LoadingRegion className="flex flex-col gap-4 pb-4 md:flex-row md:overflow-x-hidden">
      {COMMISSION_KANBAN_COLUMNS.map((status, index) => (
        <div
          key={status}
          className="w-full rounded-lg bg-card p-3 md:w-64 md:shrink-0"
        >
          <Skeleton className="mb-3 h-4 w-24" />
          <div className="space-y-2">
            {Array.from(
              { length: CARDS_PER_COLUMN[index % CARDS_PER_COLUMN.length] },
              (_, card) => (
                <Skeleton key={card} className="h-20 rounded-md" />
              ),
            )}
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}
