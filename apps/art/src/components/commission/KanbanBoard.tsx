'use client';

import { COMMISSION_KANBAN_COLUMNS } from '@/constants/commission';
import { useCommissionsKanban } from '@/hooks/useCommissionsKanban';
import { KanbanColumn } from './KanbanColumn';
import { KanbanBoardSkeleton } from './KanbanBoardSkeleton';

export function KanbanBoard() {
  const { columns, isLoading } = useCommissionsKanban();

  return (
    <div>
      {isLoading ? (
        <KanbanBoardSkeleton />
      ) : (
        <div className="flex flex-col gap-4 pb-4 md:flex-row md:overflow-x-auto">
          {COMMISSION_KANBAN_COLUMNS.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              items={columns.get(status) ?? []}
            />
          ))}
        </div>
      )}
    </div>
  );
}
