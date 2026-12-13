'use client';

import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from '@dnd-kit/core';
import { ChevronDown, GripVertical, TriangleAlert } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import { fieldSpan, type BuilderField } from '@/lib/order-form-builder';
import { OrderFormStyleIcon } from './OrderFormStyleIcon';

function useFieldSummary(money: OrderFormMoney) {
  const { t } = useTranslation('art');
  return (field: BuilderField): string | null => {
    const { unitAmount, rushAmount, rushDays, privateFee } = field.config;
    if (field.kind === 'NUMBER' && unitAmount)
      return t('app.orderForms.summary.each', {
        price: money.money(unitAmount),
      });
    if (field.kind === 'DATE' && rushAmount && rushDays)
      return t('app.orderForms.summary.rush', {
        price: money.money(rushAmount),
        count: rushDays,
      });
    if (field.kind === 'GALLERY_CONSENT' && privateFee)
      return t('app.orderForms.summary.private', {
        price: money.money(privateFee),
      });
    if (field.choices.length === 0) return null;
    const span = fieldSpan({ ...field, required: true });
    return span ? money.span(span) : null;
  };
}

/** A closed question: its name and what it adds, one tap from editing. */
export function OrderFormQuestionRow({
  field,
  money,
  hasProblem,
  onOpen,
  dragAttributes,
  dragListeners,
  isDragging,
}: {
  field: BuilderField;
  money: OrderFormMoney;
  hasProblem: boolean;
  onOpen: () => void;
  dragAttributes: DraggableAttributes;
  dragListeners: DraggableSyntheticListeners;
  isDragging: boolean;
}) {
  const { t } = useTranslation('art');
  const summary = useFieldSummary(money)(field);
  const name = field.label.trim() || t('app.orderForms.untitled');

  return (
    <div
      className={cn(
        'flex min-h-16 items-center gap-1 rounded-xl bg-surface pr-2 shadow-card',
        isDragging && 'relative z-10 ring-2 ring-primary shadow-raised',
      )}
    >
      <button
        type="button"
        {...dragAttributes}
        {...dragListeners}
        aria-label={t('app.orderForms.question.drag', { label: name })}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-text-2 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
      >
        <GripVertical aria-hidden className="size-4" />
      </button>
      <button
        type="button"
        onClick={onOpen}
        aria-expanded={false}
        className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg py-2 pl-1 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <OrderFormStyleIcon field={field} />
        <span
          className={cn(
            'min-w-0 flex-1 truncate text-[15px] font-semibold',
            !field.label.trim() && 'text-text-2',
          )}
        >
          {name}
        </span>
        {hasProblem && (
          <TriangleAlert
            aria-hidden
            className="size-4 shrink-0 text-destructive"
          />
        )}
        {summary && (
          <span className="nums hidden shrink-0 text-[15px] text-text-2 sm:inline">
            {summary}
          </span>
        )}
        {!field.required && (
          <span className="shrink-0 text-[13px] text-text-2">
            {t('app.orderForms.question.optional')}
          </span>
        )}
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-control bg-field"
        >
          <ChevronDown className="size-4" />
        </span>
      </button>
    </div>
  );
}
