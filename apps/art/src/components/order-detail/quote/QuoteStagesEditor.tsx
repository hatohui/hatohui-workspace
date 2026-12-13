'use client';

import { useRef } from 'react';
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
import { GripVertical, Plus, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Input, cn } from '@hatohui/ui';
import { FIELD_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';
import {
  QUOTE_FORM_LIMITS,
  newStage,
  type QuoteFormStage,
} from '@/lib/quote-review';

const ICON_BUTTON_CLASS =
  'flex size-11 shrink-0 items-center justify-center rounded-lg text-text-2 hover:bg-sunken hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50';

function SortableStageRow({
  stage,
  index,
  invalid,
  disabled,
  onLabel,
  onRemove,
  inputRef,
}: {
  stage: QuoteFormStage;
  index: number;
  invalid: boolean;
  disabled: boolean;
  onLabel: (label: string) => void;
  onRemove: () => void;
  inputRef: (node: HTMLInputElement | null) => void;
}) {
  const { t } = useTranslation('art');
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stage.key, disabled });
  const name =
    stage.label.trim() || t('app.quote.stageUntitled', { n: index + 1 });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition: transition,
      }}
      className={cn('flex items-center gap-1', isDragging && 'relative z-10')}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        disabled={disabled}
        aria-label={t('app.quote.stageDrag', { label: name })}
        className={cn(
          ICON_BUTTON_CLASS,
          '-ml-3 w-9 cursor-grab touch-none active:cursor-grabbing',
        )}
      >
        <GripVertical aria-hidden className="size-4" />
      </button>
      <Input
        ref={inputRef}
        value={stage.label}
        maxLength={QUOTE_FORM_LIMITS.label}
        disabled={disabled}
        aria-label={t('app.quote.stageName', { n: index + 1 })}
        aria-invalid={invalid || undefined}
        onChange={(event) => onLabel(event.target.value)}
        className={cn(
          FIELD_CLASS,
          'min-w-0 flex-1',
          isDragging && 'shadow-raised',
          invalid && 'border-destructive',
        )}
      />
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={t('app.quote.removeStage', { label: name })}
        className={ICON_BUTTON_CLASS}
      >
        <X aria-hidden className="size-4" />
      </button>
    </li>
  );
}

/** The order's stages: rename, reorder, add and remove. */
export function QuoteStagesEditor({
  stages,
  showProblems,
  disabled,
  onChange,
}: {
  stages: QuoteFormStage[];
  showProblems: boolean;
  disabled: boolean;
  onChange: (stages: QuoteFormStage[]) => void;
}) {
  const { t } = useTranslation('art');
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const focusNext = useRef<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = stages.findIndex((stage) => stage.key === active.id);
    const to = stages.findIndex((stage) => stage.key === over.id);
    if (from < 0 || to < 0) return;
    onChange(arrayMove(stages, from, to));
  };

  const add = () => {
    const stage = newStage();
    focusNext.current = stage.key;
    onChange([...stages, stage]);
  };

  const missing = showProblems && stages.some((stage) => !stage.label.trim());

  return (
    <div className="space-y-2">
      {stages.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={stages.map((stage) => stage.key)}
            strategy={verticalListSortingStrategy}
          >
            <ol className="space-y-2 pl-3">
              {stages.map((stage, index) => (
                <SortableStageRow
                  key={stage.key}
                  stage={stage}
                  index={index}
                  disabled={disabled}
                  invalid={showProblems && !stage.label.trim()}
                  inputRef={(node) => {
                    if (!node) {
                      inputs.current.delete(stage.key);
                      return;
                    }
                    inputs.current.set(stage.key, node);
                    if (focusNext.current === stage.key) {
                      focusNext.current = null;
                      node.focus();
                    }
                  }}
                  onLabel={(label) =>
                    onChange(
                      stages.map((item) =>
                        item.key === stage.key ? { ...item, label } : item,
                      ),
                    )
                  }
                  onRemove={() =>
                    onChange(stages.filter((item) => item.key !== stage.key))
                  }
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      )}
      {missing && (
        <p className="text-[13px] text-destructive">
          {t('app.quote.stageMissing')}
        </p>
      )}
      {stages.length < QUOTE_FORM_LIMITS.stages && (
        <button
          type="button"
          onClick={add}
          disabled={disabled}
          className={cn(
            QUIET_BUTTON_CLASS,
            'ml-6 inline-flex items-center gap-1.5 disabled:opacity-50',
          )}
        >
          <Plus aria-hidden className="size-4" />
          {t('app.quote.addStage')}
        </button>
      )}
    </div>
  );
}
