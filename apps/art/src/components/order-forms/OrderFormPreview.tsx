'use client';

import { useMemo, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Checkbox, Input, Label, Textarea } from '@hatohui/ui';
import { CARD_TITLE_CLASS, FIELD_CLASS } from '@/constants/ui';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { useOrderFieldText } from '@/hooks/useOrderFieldText';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import { daysUntil, type FormAnswer } from '@/lib/order-form';
import {
  estimateAnswers,
  toFieldDto,
  type BuilderDoc,
  type BuilderField,
} from '@/lib/order-form-builder';
import { DateField } from '@/components/shared/DateField';
import { OrderCard } from '@/components/commission/order/OrderCard';
import { OrderFieldChoices } from '@/components/commission/order/OrderFieldChoices';
import { OrderFieldHint } from '@/components/commission/order/OrderFieldHint';
import { OrderNumberStepper } from '@/components/commission/order/OrderNumberStepper';

const today = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

/** The form as clients will fill it in, with a live estimate. */
export function OrderFormPreview({
  doc,
  money,
  labels,
}: {
  doc: BuilderDoc;
  money: OrderFormMoney;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { t } = useTranslation('art');
  const text = useOrderFieldText(labels);
  const [answers, setAnswers] = useState<Record<string, FormAnswer>>({});
  const [keepsPrivate, setKeepsPrivate] = useState(false);
  const set = (key: string, answer: FormAnswer) =>
    setAnswers((current) => ({ ...current, [key]: answer }));

  const estimate = useMemo(
    () =>
      estimateAnswers(
        doc,
        Object.fromEntries(
          Object.entries(answers).map(([key, answer]) => [
            key,
            {
              choiceKeys: answer.choiceIds,
              number: answer.number,
              date: answer.date,
            },
          ]),
        ),
        keepsPrivate,
        (date, days) => daysUntil(date) < days,
      ),
    [doc, answers, keepsPrivate],
  );

  const card = (field: BuilderField) => {
    const dto = toFieldDto(field);
    const id = `preview-${field.key}`;
    const answer = answers[field.key];
    const label = text.label(dto);

    if (field.kind === 'CONTACT') {
      return (
        <OrderCard key={field.key} title={label}>
          <p className="text-[15px] text-text-2">
            {t('app.orderForms.preview.contact')}
          </p>
        </OrderCard>
      );
    }
    if (field.kind === 'GALLERY_CONSENT') {
      return (
        <OrderCard key={field.key} title={label}>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <Checkbox
              checked={keepsPrivate}
              onCheckedChange={(checked) => setKeepsPrivate(checked === true)}
            />
            {t('app.orderForms.preview.keepPrivate')}
            {field.config.privateFee ? (
              <span className="nums ml-auto text-text-2">
                {t('app.orderForms.summary.single', {
                  price: money.money(field.config.privateFee),
                })}
              </span>
            ) : null}
          </label>
        </OrderCard>
      );
    }
    if (field.kind === 'IMAGES' || field.kind === 'TERMS') {
      return (
        <OrderCard key={field.key} title={label}>
          <OrderFieldHint field={dto} />
          <p className="flex min-h-20 items-center justify-center gap-2 rounded-lg border border-dashed border-control text-[15px] text-text-2">
            {field.kind === 'IMAGES' && (
              <ImagePlus aria-hidden className="size-5" />
            )}
            {field.kind === 'IMAGES'
              ? t('app.orderForms.preview.images', {
                  count: field.config.maxFiles ?? 5,
                })
              : t('app.orderForms.preview.terms')}
          </p>
        </OrderCard>
      );
    }
    if (
      field.choices.length > 0 ||
      field.kind === 'SINGLE_CHOICE' ||
      field.kind === 'MULTI_CHOICE'
    ) {
      return (
        <OrderCard key={field.key} as="fieldset" title={label}>
          <OrderFieldHint field={dto} />
          <OrderFieldChoices
            id={id}
            field={dto}
            answer={answer}
            labels={labels}
            invalid={false}
            columns={1}
            onChange={(next) => set(field.key, next)}
          />
        </OrderCard>
      );
    }

    let control;
    if (field.kind === 'NUMBER') {
      control = (
        <OrderNumberStepper
          id={id}
          label={label}
          value={answer?.number}
          min={field.config.min}
          max={field.config.max}
          invalid={false}
          onChange={(number) => set(field.key, { number })}
        />
      );
    } else if (field.kind === 'DATE') {
      control = (
        <DateField
          id={id}
          value={answer?.date ?? ''}
          minDate={today()}
          onChange={(date) => set(field.key, { date })}
        />
      );
    } else if (field.kind === 'LONG_TEXT') {
      control = (
        <Textarea
          id={id}
          rows={4}
          maxLength={field.config.maxLength}
          value={answer?.text ?? ''}
          onChange={(event) => set(field.key, { text: event.target.value })}
          className="bg-field text-[15px]"
        />
      );
    } else {
      control = (
        <Input
          id={id}
          maxLength={field.config.maxLength}
          value={answer?.text ?? ''}
          onChange={(event) => set(field.key, { text: event.target.value })}
          className={FIELD_CLASS}
        />
      );
    }
    return (
      <OrderCard key={field.key}>
        <Label
          htmlFor={id}
          required={field.required}
          className={CARD_TITLE_CLASS}
        >
          {label}
        </Label>
        <OrderFieldHint field={dto} />
        {control}
      </OrderCard>
    );
  };

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h2 className="sr-only">{t('app.orderForms.preview.title')}</h2>
      {doc.fields.map(card)}
      <div className="sticky bottom-4 flex items-center justify-between gap-3 rounded-xl bg-foreground px-5 py-4 text-background shadow-raised">
        <span className="text-[15px] font-medium">
          {t('app.orderForms.preview.estimate')}
        </span>
        <span className="nums text-lg font-semibold" aria-live="polite">
          {money.total(estimate.low, estimate.high)}
        </span>
      </div>
    </div>
  );
}
