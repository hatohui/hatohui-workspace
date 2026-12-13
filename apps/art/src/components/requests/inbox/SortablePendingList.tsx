'use client';

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import type { RequestFacts } from '@/hooks/useRequestFacts';
import { InboxRow } from './InboxRow';
import { PriceLine } from './PendingRequestCard';
import { RequestDecision } from './RequestDecision';

export function SortablePendingList({
  rows,
  isBusy,
  onMove,
  onAccept,
  onDecline,
}: {
  rows: RequestFacts[];
  isBusy: (id: string) => boolean;
  onMove: (from: string, to: string) => void;
  onAccept: (row: RequestFacts) => void;
  onDecline: (row: RequestFacts) => void;
}) {
  const { t } = useTranslation('art');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const names = new Map(rows.map((row) => [row.id, row.name]));
  const place = (id: string | number) =>
    rows.findIndex((row) => row.id === id) + 1;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) {
      onMove(String(active.id), String(over.id));
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable: t('app.inbox.drag.instructions'),
        },
        announcements: {
          onDragStart: ({ active }) =>
            t('app.inbox.drag.picked', {
              name: names.get(String(active.id)),
              place: place(active.id),
            }),
          onDragOver: ({ active, over }) =>
            over
              ? t('app.inbox.drag.over', {
                  name: names.get(String(active.id)),
                  place: place(over.id),
                })
              : undefined,
          onDragEnd: ({ active, over }) =>
            t('app.inbox.drag.dropped', {
              name: names.get(String(active.id)),
              place: place(over?.id ?? active.id),
            }),
          onDragCancel: ({ active }) =>
            t('app.inbox.drag.cancelled', {
              name: names.get(String(active.id)),
            }),
        },
      }}
    >
      <SortableContext
        items={rows.map((row) => row.id)}
        strategy={verticalListSortingStrategy}
      >
        <ol className="space-y-2">
          {rows.map((row) => (
            <SortableRow
              key={row.id}
              row={row}
              disabled={isBusy(row.id)}
              onAccept={() => onAccept(row)}
              onDecline={() => onDecline(row)}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({
  row,
  disabled,
  onAccept,
  onDecline,
}: {
  row: RequestFacts;
  disabled: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const { t } = useTranslation('art');
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('relative', isDragging && 'z-20')}
    >
      <InboxRow
        facts={row}
        className={cn(isDragging && 'shadow-raised')}
        handle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={t('app.inbox.drag.handle', { name: row.name })}
            className="relative z-10 flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-text-2 hover:bg-sunken hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
          >
            <GripVertical className="size-5" aria-hidden />
          </button>
        }
        status={<PriceLine facts={row} />}
        action={
          <RequestDecision
            name={row.name}
            compact
            disabled={disabled}
            onAccept={onAccept}
            onDecline={onDecline}
            className="hidden md:flex"
          />
        }
      />
    </li>
  );
}
