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
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { TermsProblem, TermsSection } from '@/lib/terms';
import { TermsSectionCard } from './TermsSectionCard';

interface ListProps {
  sections: TermsSection[];
  openIds: Set<string>;
  problems: Map<string, TermsProblem>;
  showProblems: boolean;
  liveIds: Set<string>;
  focusId: string | null;
  onToggleOpen: (id: string) => void;
  onChange: (id: string, patch: Partial<TermsSection>) => void;
  onRemove: (id: string) => void;
  onReorder: (sections: TermsSection[]) => void;
}

function SortableSection({
  section,
  props,
}: {
  section: TermsSection;
  props: ListProps;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });
  return (
    <li
      ref={setNodeRef}
      id={`terms-section-${section.id}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className="scroll-mt-24"
    >
      <TermsSectionCard
        section={section}
        open={props.openIds.has(section.id)}
        problem={props.problems.get(section.id)}
        showProblem={props.showProblems}
        removable={!props.liveIds.has(section.id)}
        focusTitle={props.focusId === section.id}
        onToggleOpen={() => props.onToggleOpen(section.id)}
        onChange={(patch) => props.onChange(section.id, patch)}
        onRemove={() => props.onRemove(section.id)}
        dragAttributes={attributes}
        dragListeners={listeners}
        isDragging={isDragging}
      />
    </li>
  );
}

/** The sections in the order clients read them; drag or use the keyboard to move. */
export function TermsSectionList(props: ListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = props.sections.findIndex((s) => s.id === active.id);
    const to = props.sections.findIndex((s) => s.id === over.id);
    if (from < 0 || to < 0) return;
    props.onReorder(arrayMove(props.sections, from, to));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={props.sections.map((section) => section.id)}
        strategy={verticalListSortingStrategy}
      >
        <ol className="space-y-4">
          {props.sections.map((section) => (
            <SortableSection key={section.id} section={section} props={props} />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}
