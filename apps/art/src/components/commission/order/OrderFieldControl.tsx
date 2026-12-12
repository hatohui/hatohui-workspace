'use client';

import type { OrderFormFieldDto } from '@hatohui/models';
import { Input, Textarea, cn } from '@hatohui/ui';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { useOrderFieldText } from '@/hooks/useOrderFieldText';
import { answerKey, isChoiceField, type FormAnswer } from '@/lib/order-form';
import { DateField } from '@/components/shared/DateField';
import { OrderFieldChoices } from './OrderFieldChoices';
import { OrderNumberStepper } from './OrderNumberStepper';

const today = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

/** The input for one of the artist's questions. */
export function OrderFieldControl({
  field,
  form,
  labels,
  validation,
  columns = 1,
}: {
  field: OrderFormFieldDto;
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
  columns?: 1 | 2;
}) {
  const text = useOrderFieldText(labels);
  const id = answerKey(field.id);
  const answer = form.state.answers[field.id];
  const error = validation.errorFor(id);
  const invalid = Boolean(error);
  const describedBy = error ? `${id}-error` : undefined;
  const set = (value: FormAnswer) => {
    form.setAnswer(field.id, value);
    if (isChoiceField(field) || field.kind === 'DATE') validation.touch(id);
  };
  const { maxLength, min, max } = field.config;

  if (isChoiceField(field)) {
    return (
      <OrderFieldChoices
        id={id}
        field={field}
        answer={answer}
        labels={labels}
        invalid={invalid}
        columns={columns}
        onChange={set}
      />
    );
  }

  if (field.kind === 'NUMBER') {
    return (
      <OrderNumberStepper
        id={id}
        label={text.label(field)}
        value={answer?.number}
        min={min}
        max={max}
        invalid={invalid}
        describedBy={describedBy}
        onChange={(number) => {
          set({ number });
          validation.touch(id);
        }}
      />
    );
  }

  if (field.kind === 'DATE') {
    return (
      <DateField
        id={id}
        value={answer?.date ?? ''}
        minDate={today()}
        invalid={invalid}
        onChange={(date) => set({ date })}
      />
    );
  }

  const shared = {
    id,
    value: answer?.text ?? '',
    maxLength,
    'aria-invalid': invalid || undefined,
    'aria-describedby': describedBy,
    onBlur: () => validation.touch(id),
    className: cn('bg-field text-[15px]', invalid && 'border-destructive'),
  };

  return field.kind === 'LONG_TEXT' ? (
    <Textarea
      {...shared}
      rows={4}
      onChange={(event) => set({ text: event.target.value })}
    />
  ) : (
    <Input
      {...shared}
      className={cn(shared.className, 'h-12')}
      onChange={(event) => set({ text: event.target.value })}
    />
  );
}
