'use client';

import { useEffect, useId, useRef } from 'react';
import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from '@dnd-kit/core';
import { ChevronDown, GripVertical, Lock, Trash2 } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Input, Switch, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  FIELD_CLASS,
  OUTLINE_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  DELIVERY_KEY,
  STAGE_PLAN_LIMITS,
  paymentsAt,
  type EditorStage,
  type StagePlanDoc,
} from '@/lib/stage-plan';
import { OrderFormNumberBox } from '../OrderFormNumberBox';
import { OrderFormProblem } from '../OrderFormProblem';
import { PaymentStepPopover } from './PaymentStepPopover';
import type { PaymentActions } from './StagePaymentsPanel';
import { usePaymentText } from './usePaymentText';

const parseDays = (text: string): number | null => {
  const value = Number(text.replace(/[^\d]/g, ''));
  if (!text.trim() || !Number.isFinite(value) || value <= 0) return null;
  return Math.min(Math.round(value), STAGE_PLAN_LIMITS.days);
};

const ROW_CLASS =
  'flex min-h-16 items-center gap-1 rounded-xl bg-surface pr-2 shadow-card';

/** The share of the quote due at a stage; tapping it edits the step. */
function PaymentCoin({
  doc,
  stageKey,
  money,
  payments,
}: {
  doc: StagePlanDoc;
  stageKey: string;
  money: OrderFormMoney;
  payments: PaymentActions;
}) {
  const { t } = useTranslation('art');
  const text = usePaymentText(money);
  const steps = paymentsAt(doc, stageKey);
  const first = steps[0];
  if (!first) return null;
  const id = `row:${first.id}`;
  const label = steps
    .map((step) => (step.amount ? text.amount(step) : '?'))
    .join(' + ');
  return (
    <PaymentStepPopover
      open={payments.openId === id}
      onOpenChange={(open) => payments.setOpenId(open ? id : null)}
      step={first}
      doc={doc}
      money={money}
      onChange={(patch, target) => payments.change(first, patch, target)}
      onRemove={() => payments.remove(first)}
    >
      <button
        type="button"
        aria-label={t('app.orderForms.stages.paymentAt', {
          amount: label,
          stage: text.stageName(doc, stageKey),
        })}
        className="nums flex min-h-11 shrink-0 cursor-pointer items-center rounded-lg px-2 text-[15px] font-semibold text-accent-foreground hover:bg-tint-coral focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {label}
      </button>
    </PaymentStepPopover>
  );
}

function StageDays({ stage }: { stage: EditorStage }) {
  const { t } = useTranslation('art');
  if (!stage.active)
    return (
      <span className="shrink-0 text-[13px] text-text-2">
        {t('app.orderForms.stages.off')}
      </span>
    );
  if (stage.days == null) return null;
  return (
    <span className="nums hidden w-20 shrink-0 text-right text-[15px] text-text-2 sm:inline">
      {t('app.orderForms.stages.days', { count: stage.days })}
    </span>
  );
}

/** A closed stage: its number, name and what's due, one tap from editing. */
export function StageRow({
  stage,
  index,
  doc,
  money,
  payments,
  onOpen,
  dragAttributes,
  dragListeners,
  isDragging,
}: {
  stage: EditorStage;
  index: number;
  doc: StagePlanDoc;
  money: OrderFormMoney;
  payments: PaymentActions;
  onOpen: () => void;
  dragAttributes: DraggableAttributes;
  dragListeners: DraggableSyntheticListeners;
  isDragging: boolean;
}) {
  const { t } = useTranslation('art');
  const name = stage.label.trim() || t('app.orderForms.stages.untitled');
  return (
    <div
      className={cn(
        ROW_CLASS,
        isDragging && 'relative z-10 ring-2 ring-primary shadow-raised',
      )}
    >
      <button
        type="button"
        {...dragAttributes}
        {...dragListeners}
        aria-label={t('app.orderForms.stages.drag', { label: name })}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-text-2 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
      >
        <GripVertical aria-hidden className="size-4" />
      </button>
      <span
        aria-hidden
        className={cn(
          'nums flex size-6 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold',
          stage.active
            ? 'bg-foreground text-background'
            : 'border border-control text-text-2',
        )}
      >
        {index + 1}
      </span>
      <div
        className={cn(
          'min-w-0 flex-1 py-2 pl-2',
          !stage.active && 'text-text-2',
        )}
      >
        <p
          className={cn(
            'truncate text-[15px] font-semibold',
            !stage.label.trim() && 'text-text-2',
          )}
        >
          <span className="sr-only">
            {t('app.orderForms.stages.number', { n: index + 1 })}{' '}
          </span>
          {name}
        </p>
        {stage.description.trim() && (
          <p className="truncate text-[13px] text-text-2">
            {stage.description}
          </p>
        )}
      </div>
      <PaymentCoin
        doc={doc}
        stageKey={stage.key}
        money={money}
        payments={payments}
      />
      <StageDays stage={stage} />
      <button
        type="button"
        onClick={onOpen}
        aria-expanded={false}
        aria-label={t('app.orderForms.stages.edit', { label: name })}
        className="ml-1 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-control bg-field hover:bg-sunken focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ChevronDown aria-hidden className="size-4" />
      </button>
    </div>
  );
}

/** An open stage: name, what happens, how long it takes, and whether it's used. */
export function StageEditor({
  stage,
  focus,
  onChange,
  onRemove,
  onDone,
}: {
  stage: EditorStage;
  focus: boolean;
  onChange: (patch: Partial<EditorStage>, target: string) => void;
  onRemove: () => void;
  onDone: () => void;
}) {
  const { t } = useTranslation('art');
  const labelRef = useRef<HTMLInputElement>(null);
  const daysId = useId();
  const labelId = `stage-${stage.key}`;
  const name = stage.label.trim() || t('app.orderForms.stages.untitled');
  const labelMissing = !stage.label.trim();

  useEffect(() => {
    if (focus) labelRef.current?.focus();
  }, [focus]);

  return (
    <section
      aria-label={name}
      className={cn(
        CARD_CLASS,
        'space-y-4 border-l-4 border-primary p-4 sm:p-5',
      )}
    >
      <div className="space-y-1.5">
        <Input
          ref={labelRef}
          id={labelId}
          value={stage.label}
          maxLength={STAGE_PLAN_LIMITS.label}
          aria-label={t('app.orderForms.stages.name')}
          aria-invalid={labelMissing || undefined}
          aria-describedby={labelMissing ? `${labelId}-error` : undefined}
          placeholder={t('app.orderForms.stages.name')}
          onChange={(event) => onChange({ label: event.target.value }, 'label')}
          className={cn(
            FIELD_CLASS,
            'font-medium',
            labelMissing && 'border-destructive',
          )}
        />
        {labelMissing && (
          <OrderFormProblem id={`${labelId}-error`}>
            {t('app.orderForms.stages.nameMissing')}
          </OrderFormProblem>
        )}
      </div>
      <Input
        value={stage.description}
        maxLength={STAGE_PLAN_LIMITS.description}
        aria-label={t('app.orderForms.stages.descriptionLabel', {
          label: name,
        })}
        placeholder={t('app.orderForms.stages.description')}
        onChange={(event) =>
          onChange({ description: event.target.value }, 'description')
        }
        className={FIELD_CLASS}
      />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-3">
          <label htmlFor={daysId} className="text-[15px]">
            {t('app.orderForms.stages.takes')}
          </label>
          <OrderFormNumberBox
            id={daysId}
            value={stage.days}
            parse={parseDays}
            format={(value) => (value == null ? '' : String(value))}
            onChange={(days) => onChange({ days }, 'days')}
            label={t('app.orderForms.stages.takes')}
            suffix={t('app.orderForms.stages.daysUnit', {
              count: stage.days ?? 0,
            })}
            className="w-32"
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <Switch
            checked={stage.active}
            onCheckedChange={(active) => onChange({ active }, 'active')}
          />
          {t('app.orderForms.stages.useOnNew')}
        </label>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          type="button"
          variant="ghost"
          onClick={onRemove}
          className={cn(
            QUIET_BUTTON_CLASS,
            '-ml-3 text-destructive hover:bg-destructive/10 hover:text-destructive',
          )}
        >
          <Trash2 aria-hidden />
          {t('app.orderForms.stages.remove')}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onDone}
          className={OUTLINE_BUTTON_CLASS}
        >
          {t('app.orderForms.stages.done')}
        </Button>
      </div>
    </section>
  );
}

/** The last stage every order ends with; it can carry payments but not move. */
export function DeliveryRow({
  doc,
  money,
  payments,
}: {
  doc: StagePlanDoc;
  money: OrderFormMoney;
  payments: PaymentActions;
}) {
  const { t } = useTranslation('art');
  return (
    <div className={cn(ROW_CLASS, 'pl-3')}>
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sunken text-text-2"
      >
        <Lock className="size-4" />
      </span>
      <div className="min-w-0 flex-1 py-2 pl-2">
        <p className="truncate text-[15px] font-semibold">
          {t('app.orderForms.stages.delivery')}
        </p>
        <p className="truncate text-[13px] text-text-2">
          {t('app.orderForms.stages.deliveryHint')}
        </p>
      </div>
      <PaymentCoin
        doc={doc}
        stageKey={DELIVERY_KEY}
        money={money}
        payments={payments}
      />
      <span className="hidden w-20 shrink-0 text-[15px] text-text-2 sm:inline">
        {t('app.orderForms.stages.sameDay')}
      </span>
      <span aria-hidden className="size-11 shrink-0" />
    </div>
  );
}
