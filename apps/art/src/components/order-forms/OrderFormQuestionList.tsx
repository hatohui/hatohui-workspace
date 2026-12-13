'use client';

import { useState, type ReactNode } from 'react';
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
import { Lock, Plus } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { QUIET_BUTTON_CLASS } from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  BUILDER_LIMITS,
  type BuilderField,
  type BuilderProblem,
  type QuestionStyle,
} from '@/lib/order-form-builder';
import { OrderFormKindMenu } from './OrderFormKindMenu';
import {
  OrderFormQuestionEditor,
  type QuestionActions,
} from './OrderFormQuestionEditor';
import { OrderFormQuestionRow } from './OrderFormQuestionRow';

interface ListProps {
  fields: BuilderField[];
  openKey: string | null;
  focusKey: string | null;
  problems: BuilderProblem[];
  money: OrderFormMoney;
  actionsFor: (field: BuilderField) => QuestionActions;
  onOpen: (key: string) => void;
  onMove: (fromKey: string, toKey: string) => void;
  /** Adds a question before the one with this key, or at the end. */
  onAdd: (style: QuestionStyle, beforeKey: string | null) => void;
}

function SortableQuestion({
  field,
  props,
  before,
}: {
  field: BuilderField;
  props: ListProps;
  before: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.key });
  const isOpen = props.openKey === field.key;
  const problems = props.problems.filter((p) => p.fieldKey === field.key);
  return (
    <li
      ref={setNodeRef}
      id={`question-row-${field.key}`}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      className="scroll-mt-24"
    >
      {before}
      {isOpen ? (
        <OrderFormQuestionEditor
          field={field}
          money={props.money}
          problems={problems}
          actions={props.actionsFor(field)}
          focusLabel={props.focusKey === field.key}
        />
      ) : (
        <OrderFormQuestionRow
          field={field}
          money={props.money}
          hasProblem={problems.length > 0}
          onOpen={() => props.onOpen(field.key)}
          dragAttributes={attributes}
          dragListeners={listeners}
          isDragging={isDragging}
        />
      )}
    </li>
  );
}

/** Every question in order, one open for editing, with places to add more. */
export function OrderFormQuestionList(props: ListProps) {
  const { t } = useTranslation('art');
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const canAdd = props.fields.length < BUILDER_LIMITS.fields - 1;
  const add = (beforeKey: string | null) => (style: QuestionStyle) =>
    props.onAdd(style, beforeKey);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) {
      props.onMove(String(active.id), String(over.id));
    }
  };

  const insertPoint = (beforeKey: string) =>
    canAdd && (
      <div className="relative h-2">
        <OrderFormKindMenu
          open={menuAt === beforeKey}
          onOpenChange={(open) => setMenuAt(open ? beforeKey : null)}
          onPick={add(beforeKey)}
          trigger={
            <button
              type="button"
              aria-label={t('app.orderForms.addQuestionHere')}
              className={cn(
                'group absolute inset-x-0 top-1/2 z-10 flex h-11 -translate-y-1/2 cursor-pointer items-center justify-center opacity-0 transition-opacity',
                'hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none data-[state=open]:opacity-100',
              )}
            >
              <span
                aria-hidden
                className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-primary"
              />
              <span className="relative flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50">
                <Plus aria-hidden className="size-4" />
              </span>
            </button>
          }
        />
      </div>
    );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[13px] text-text-2">
          <Lock aria-hidden className="size-3.5" />
          {t('app.orderForms.alwaysAsked')}
        </p>
        {canAdd && (
          <OrderFormKindMenu
            align="end"
            open={menuAt === 'top'}
            onOpenChange={(open) => setMenuAt(open ? 'top' : null)}
            onPick={add(props.fields[0]?.key ?? null)}
            trigger={
              <button
                type="button"
                className={cn(QUIET_BUTTON_CLASS, 'flex items-center gap-1.5')}
              >
                <Plus aria-hidden className="size-4" />
                {t('app.orderForms.addQuestion')}
              </button>
            }
          />
        )}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={props.fields.map((field) => field.key)}
          strategy={verticalListSortingStrategy}
        >
          <ol>
            {props.fields.map((field, index) => (
              <SortableQuestion
                key={field.key}
                field={field}
                props={props}
                before={index > 0 ? insertPoint(field.key) : null}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      {canAdd && (
        <OrderFormKindMenu
          open={menuAt === 'end'}
          onOpenChange={(open) => setMenuAt(open ? 'end' : null)}
          onPick={add(null)}
          trigger={
            <button
              type="button"
              className="flex min-h-16 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-primary/60 bg-surface/60 text-[15px] font-semibold text-accent-foreground hover:bg-tint-coral focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Plus aria-hidden className="size-4" />
              {t('app.orderForms.addQuestion')}
            </button>
          }
        />
      )}
    </div>
  );
}
