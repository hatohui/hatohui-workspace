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
        <div className="flex gap-4 overflow-x-auto pb-4">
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
