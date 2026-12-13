'use client';

import { Fragment } from 'react';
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
import { Plus } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { StageIdeaDto } from '@hatohui/models';
import { Button, cn } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  STAGE_PLAN_LIMITS,
  type EditorStage,
  type StagePlanDoc,
} from '@/lib/stage-plan';
import type { PaymentActions } from './StagePaymentsPanel';
import { DeliveryRow, StageEditor, StageRow } from './StageRow';
import { StageIdeaPlaceholder, StageIdeaRow } from './StageIdeaRow';

export interface IdeaActions {
  ideas: StageIdeaDto[];
  isLoading: boolean;
  add: (idea: StageIdeaDto) => void;
  dismiss: (idea: StageIdeaDto) => void;
}

export interface StageActions {
  openKey: string | null;
  focusKey: string | null;
  open: (key: string | null) => void;
  change: (
    stage: EditorStage,
    patch: Partial<EditorStage>,
    target: string,
  ) => void;
  remove: (stage: EditorStage) => void;
  move: (fromKey: string, toKey: string) => void;
  add: () => void;
}

function SortableStage({
  stage,
  index,
  doc,
  money,
  stages,
  payments,
}: {
  stage: EditorStage;
  index: number;
  doc: StagePlanDoc;
  money: OrderFormMoney;
  stages: StageActions;
  payments: PaymentActions;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stage.key });
  return (
    <li
      ref={setNodeRef}
      id={`stage-row-${stage.key}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className="scroll-mt-24"
    >
      {stages.openKey === stage.key ? (
        <StageEditor
          stage={stage}
          focus={stages.focusKey === stage.key}
          onChange={(patch, target) => stages.change(stage, patch, target)}
          onRemove={() => stages.remove(stage)}
          onDone={() => stages.open(null)}
        />
      ) : (
        <StageRow
          stage={stage}
          index={index}
          doc={doc}
          money={money}
          payments={payments}
          onOpen={() => stages.open(stage.key)}
          dragAttributes={attributes}
          dragListeners={listeners}
          isDragging={isDragging}
        />
      )}
    </li>
  );
}

/** Every stage in order, ending with delivery, with a place to add more. */
export function StageList({
  doc,
  money,
  stages,
  payments,
  ideas,
}: {
  doc: StagePlanDoc;
  money: OrderFormMoney;
  stages: StageActions;
  payments: PaymentActions;
  ideas: IdeaActions;
}) {
  const { t } = useTranslation('art');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const canAdd = doc.stages.length < STAGE_PLAN_LIMITS.stages;

  // Each idea sits after the stage it names; one whose stage is gone goes last.
  const keys = new Set(doc.stages.map((stage) => stage.key));
  const lastKey = doc.stages.at(-1)?.key ?? null;
  const ideasAfter = (key: string | null) =>
    ideas.ideas
      .filter((idea) =>
        idea.afterKey === null || keys.has(idea.afterKey)
          ? idea.afterKey === key
          : key === lastKey,
      )
      .map((idea) => (
        <StageIdeaRow
          key={idea.id}
          idea={idea}
          canAdd={canAdd}
          onAdd={() => ideas.add(idea)}
          onDismiss={() => ideas.dismiss(idea)}
        />
      ));

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id)
      stages.move(String(active.id), String(over.id));
  };

  return (
    <div className="space-y-2">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={doc.stages.map((stage) => stage.key)}
          strategy={verticalListSortingStrategy}
        >
          <ol
            aria-label={t('app.orderForms.stages.listLabel')}
            className="space-y-2"
          >
            {ideasAfter(null)}
            {doc.stages.map((stage, index) => (
              <Fragment key={stage.key}>
                <SortableStage
                  stage={stage}
                  index={index}
                  doc={doc}
                  money={money}
                  stages={stages}
                  payments={payments}
                />
                {ideasAfter(stage.key)}
              </Fragment>
            ))}
            {ideas.isLoading && <StageIdeaPlaceholder />}
          </ol>
        </SortableContext>
      </DndContext>
      <DeliveryRow doc={doc} money={money} payments={payments} />
      {canAdd ? (
        <Button
          type="button"
          variant="outline"
          onClick={stages.add}
          className={cn(OUTLINE_BUTTON_CLASS, 'w-full')}
        >
          <Plus aria-hidden />
          {t('app.orderForms.stages.add')}
        </Button>
      ) : (
        <p className="text-center text-[13px] text-text-2">
          {t('app.orderForms.stages.full', {
            count: STAGE_PLAN_LIMITS.stages,
          })}
        </p>
      )}
    </div>
  );
}
