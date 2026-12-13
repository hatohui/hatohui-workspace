'use client';

import { useEffect, useRef, useState } from 'react';
import { Copy, MoreHorizontal, Trash2 } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { OrderFormFieldConfigDto } from '@hatohui/models';
import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Switch,
  cn,
} from '@hatohui/ui';
import {
  CARD_CLASS,
  FIELD_CLASS,
  OUTLINE_BUTTON_CLASS,
  POPOVER_CLASS,
} from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  BUILDER_LIMITS,
  canBeOptional,
  canRemove,
  isChoiceKind,
  styleOf,
  type BuilderField,
  type BuilderProblem,
  type QuestionStyle,
} from '@/lib/order-form-builder';
import {
  OrderFormChoicesEditor,
  type ChoiceActions,
} from './OrderFormChoicesEditor';
import { OrderFormFieldSettings } from './OrderFormFieldSettings';
import { OrderFormProblem } from './OrderFormProblem';
import { OrderFormSegmented } from './OrderFormSegmented';
import { OrderFormStyleIcon } from './OrderFormStyleIcon';

const SWITCHABLE: readonly QuestionStyle[] = ['pictures', 'list', 'text'];

export interface QuestionActions {
  patch: (patch: Partial<BuilderField>, target: string) => void;
  config: (patch: Partial<OrderFormFieldConfigDto>, target: string) => void;
  restyle: (style: QuestionStyle) => void;
  choices: ChoiceActions;
  duplicate: () => void;
  remove: () => void;
  done: () => void;
}

/** The one open question: its wording, choices, prices and whether it is required. */
export function OrderFormQuestionEditor({
  field,
  money,
  problems,
  actions,
  focusLabel,
}: {
  field: BuilderField;
  money: OrderFormMoney;
  problems: BuilderProblem[];
  actions: QuestionActions;
  focusLabel: boolean;
}) {
  const { t } = useTranslation('art');
  const [menuOpen, setMenuOpen] = useState(false);
  const labelRef = useRef<HTMLInputElement>(null);
  const style = styleOf(field);
  const name = field.label.trim() || t('app.orderForms.untitled');
  const labelMissing = problems.some((p) => p.target === 'label');
  const labelId = `question-${field.key}`;

  useEffect(() => {
    if (focusLabel) labelRef.current?.focus();
  }, [focusLabel]);

  return (
    <section
      aria-label={name}
      className={cn(
        CARD_CLASS,
        'space-y-4 border-l-4 border-primary p-4 sm:p-5',
      )}
    >
      <div className="flex items-start gap-3">
        <OrderFormStyleIcon field={field} className="mt-3" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Input
            ref={labelRef}
            id={labelId}
            value={field.label}
            maxLength={BUILDER_LIMITS.label}
            aria-label={t('app.orderForms.question.label')}
            aria-invalid={labelMissing || undefined}
            aria-describedby={labelMissing ? `${labelId}-error` : undefined}
            placeholder={t('app.orderForms.question.label')}
            onChange={(event) =>
              actions.patch({ label: event.target.value }, 'label')
            }
            className={cn(
              FIELD_CLASS,
              'font-medium',
              labelMissing && 'border-destructive',
            )}
          />
          {labelMissing && (
            <OrderFormProblem id={`${labelId}-error`}>
              {t('app.orderForms.question.nameMissing')}
            </OrderFormProblem>
          )}
        </div>
        {canRemove(field) && (
          <Popover open={menuOpen} onOpenChange={setMenuOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t('app.orderForms.question.more', { label: name })}
                className="size-11 shrink-0 rounded-lg border-control bg-sunken shadow-none"
              >
                <MoreHorizontal aria-hidden className="size-5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className={cn(POPOVER_CLASS, 'w-48')}>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  actions.duplicate();
                }}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-[15px] hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none"
              >
                <Copy aria-hidden className="size-4" />
                {t('app.orderForms.question.duplicate')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  actions.remove();
                }}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-[15px] text-destructive hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none"
              >
                <Trash2 aria-hidden className="size-4" />
                {t('app.orderForms.question.delete')}
              </button>
            </PopoverContent>
          </Popover>
        )}
      </div>

      <Input
        value={field.help}
        maxLength={BUILDER_LIMITS.help}
        aria-label={t('app.orderForms.question.hintLabel', { label: name })}
        placeholder={t('app.orderForms.question.hint')}
        onChange={(event) =>
          actions.patch({ help: event.target.value }, 'help')
        }
        className={FIELD_CLASS}
      />

      {style && SWITCHABLE.includes(style) && (
        <OrderFormSegmented
          label={t('app.orderForms.styles.label')}
          value={style}
          options={SWITCHABLE.map((value) => ({
            value,
            label: t(`app.orderForms.styles.${value}`),
          }))}
          onChange={actions.restyle}
        />
      )}

      {isChoiceKind(field.kind) && (
        <OrderFormChoicesEditor
          field={field}
          money={money}
          problems={problems}
          actions={actions.choices}
        />
      )}

      <OrderFormFieldSettings
        field={field}
        money={money}
        hasRangeProblem={problems.some((p) => p.target === 'range')}
        onConfig={actions.config}
        onKind={(kind) => actions.patch({ kind }, 'kind')}
      />

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        {canBeOptional(field) && field.kind !== 'GALLERY_CONSENT' ? (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <Switch
              checked={field.required}
              onCheckedChange={(required) =>
                actions.patch({ required }, 'required')
              }
            />
            {t('app.orderForms.question.required')}
          </label>
        ) : (
          <span />
        )}
        <Button
          type="button"
          variant="outline"
          onClick={actions.done}
          className={OUTLINE_BUTTON_CLASS}
        >
          {t('app.orderForms.question.done')}
        </Button>
      </div>
    </section>
  );
}
