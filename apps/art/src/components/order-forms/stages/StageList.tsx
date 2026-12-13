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
import { Plus } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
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
}: {
  doc: StagePlanDoc;
  money: OrderFormMoney;
  stages: StageActions;
  payments: PaymentActions;
}) {
  const { t } = useTranslation('art');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const canAdd = doc.stages.length < STAGE_PLAN_LIMITS.stages;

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
            {doc.stages.map((stage, index) => (
              <SortableStage
                key={stage.key}
                stage={stage}
                index={index}
                doc={doc}
                money={money}
                stages={stages}
                payments={payments}
              />
            ))}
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
