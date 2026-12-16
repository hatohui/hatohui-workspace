'use client';

import { Plus, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Input, Switch, cn } from '@hatohui/ui';
import { FIELD_CLASS } from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  BUILDER_LIMITS,
  type BuilderChoice,
  type BuilderField,
  type BuilderProblem,
} from '@/lib/order-form-builder';
import { ExampleTagPicker, NO_EXAMPLES } from './ExampleTagPicker';
import { OrderFormChoicePicture } from './OrderFormChoicePicture';
import { OrderFormPriceInput } from './OrderFormPriceInput';
import { OrderFormProblem } from './OrderFormProblem';

export interface ChoiceActions {
  change: (choiceKey: string, patch: Partial<BuilderChoice>) => void;
  add: () => void;
  remove: (choiceKey: string) => void;
  setMany: (many: boolean) => void;
}

/** The choices of a picture or list question, each with its one price box. */
export function OrderFormChoicesEditor({
  field,
  money,
  problems,
  actions,
}: {
  field: BuilderField;
  money: OrderFormMoney;
  problems: BuilderProblem[];
  actions: ChoiceActions;
}) {
  const { t } = useTranslation('art');
  const isPictures = field.config.display === 'PICTURES';
  const isTick = field.kind === 'CHECKBOX';
  const canAdd = !isTick && field.choices.length < BUILDER_LIMITS.choices;
  const problemOf = (choice: BuilderChoice, target: BuilderProblem['target']) =>
    problems.some((p) => p.choiceKey === choice.key && p.target === target);
  const priceProblem = (choice: BuilderChoice) =>
    problemOf(choice, 'amount')
      ? 'amount'
      : problemOf(choice, 'maxAmount')
        ? 'maxAmount'
        : null;
  const noChoices = problems.some((p) => p.target === 'choices');

  const choice = (item: BuilderChoice, index: number) => {
    const id = `choice-${item.key}`;
    const name =
      item.label.trim() ||
      t('app.orderForms.choices.nameFor', { number: index + 1 });
    const nameMissing = problemOf(item, 'choiceLabel');
    const label = (
      <Input
        id={`${id}-label`}
        value={item.label}
        maxLength={BUILDER_LIMITS.label}
        placeholder={
          isTick
            ? t('app.orderForms.choices.tick')
            : t('app.orderForms.choices.name')
        }
        aria-label={t('app.orderForms.choices.nameFor', { number: index + 1 })}
        aria-invalid={nameMissing || undefined}
        aria-describedby={nameMissing ? `${id}-label-error` : undefined}
        onChange={(event) =>
          actions.change(item.key, { label: event.target.value })
        }
        className={cn(FIELD_CLASS, nameMissing && 'border-destructive')}
      />
    );
    const price = (
      <OrderFormPriceInput
        id={`${id}-price`}
        choice={item}
        name={name}
        money={money}
        problem={priceProblem(item)}
        onChange={(patch) => actions.change(item.key, patch)}
      />
    );
    const remove = !isTick && (
      <button
        type="button"
        onClick={() => actions.remove(item.key)}
        aria-label={t('app.orderForms.choices.remove', { label: name })}
        className={cn(
          'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-2 hover:bg-sunken hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
          isPictures &&
            'absolute top-1 right-1 size-9 bg-surface/90 shadow-card',
        )}
      >
        <X aria-hidden className="size-4" />
      </button>
    );
    const nameNote = nameMissing && (
      <OrderFormProblem id={`${id}-label-error`}>
        {t('app.orderForms.choices.nameMissing')}
      </OrderFormProblem>
    );

    if (isPictures) {
      return (
        <li key={item.key} className="relative space-y-2">
          <OrderFormChoicePicture
            imageUrl={item.imageUrl}
            name={name}
            onChange={(imageUrl) => actions.change(item.key, { imageUrl })}
          />
          {remove}
          {label}
          {nameNote}
          {price}
          <ExampleTagPicker
            value={item.exampleTag}
            label={t('app.orderForms.examples.choiceLabel', { label: name })}
            placeholder={t('app.orderForms.examples.tag')}
            noneLabel={t('app.orderForms.examples.noneForChoice')}
            onChange={(next) =>
              actions.change(item.key, {
                exampleTag: next === NO_EXAMPLES ? null : next,
              })
            }
            className="w-full"
          />
        </li>
      );
    }
    return (
      <li key={item.key} className="space-y-1.5">
        <div className="flex flex-wrap items-start gap-2 sm:flex-nowrap">
          <div className="min-w-0 flex-1 basis-full sm:basis-auto">{label}</div>
          <div className="min-w-0 flex-1 sm:w-48 sm:flex-none">{price}</div>
          {remove}
        </div>
        {nameNote}
      </li>
    );
  };

  return (
    <div className="space-y-3">
      <ul
        className={cn(
          isPictures
            ? 'grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-3'
            : 'space-y-2',
        )}
      >
        {field.choices.map(choice)}
        {canAdd && isPictures && (
          <li>
            <button
              type="button"
              onClick={actions.add}
              className="flex aspect-[8/7] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-primary/60 text-[15px] font-semibold text-foreground hover:bg-tint-coral focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <Plus aria-hidden className="size-5" />
              {t('app.orderForms.choices.add')}
            </button>
          </li>
        )}
      </ul>
      {canAdd && !isPictures && (
        <button
          type="button"
          onClick={actions.add}
          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-[15px] font-semibold text-accent-foreground hover:bg-tint-coral focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Plus aria-hidden className="size-4" />
          {t('app.orderForms.choices.add')}
        </button>
      )}
      {noChoices && (
        <OrderFormProblem>{t('app.orderForms.choices.none')}</OrderFormProblem>
      )}
      {!isTick && (
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-[15px]">
          <Switch
            checked={field.kind === 'MULTI_CHOICE'}
            onCheckedChange={actions.setMany}
          />
          {t('app.orderForms.choices.many')}
        </label>
      )}
    </div>
  );
}
