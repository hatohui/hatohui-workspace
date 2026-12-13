'use client';

import type { OrderFormFieldDto } from '@hatohui/models';
import { Label } from '@hatohui/ui';
import { CARD_TITLE_CLASS } from '@/constants/ui';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { useOrderFieldText } from '@/hooks/useOrderFieldText';
import { answerKey, isChoiceField } from '@/lib/order-form';
import { CommissionFieldError } from '../CommissionFieldError';
import { OrderCard } from './OrderCard';
import { OrderFieldControl } from './OrderFieldControl';
import { OrderFieldHint } from './OrderFieldHint';

/** One of the artist's questions, as its own card. */
export function OrderFieldCard({
  field,
  form,
  labels,
  validation,
}: {
  field: OrderFormFieldDto;
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
}) {
  const text = useOrderFieldText(labels);
  const id = answerKey(field.id);
  const limits = text.limits(field);
  const isGroup = isChoiceField(field);
  const aside = limits ? (
    <span className="nums text-[13px] text-text-2">{limits}</span>
  ) : undefined;

  return (
    <OrderCard
      as={isGroup ? 'fieldset' : 'section'}
      title={isGroup ? text.label(field) : undefined}
      aside={isGroup ? aside : undefined}
    >
      {!isGroup && (
        <div className="flex min-h-6 items-center justify-between gap-3">
          <Label
            htmlFor={id}
            required={field.required}
            className={CARD_TITLE_CLASS}
          >
            {text.label(field)}
          </Label>
          {aside}
        </div>
      )}
      <OrderFieldHint field={field} />
      <OrderFieldControl
        field={field}
        form={form}
        labels={labels}
        validation={validation}
      />
      <CommissionFieldError
        id={`${id}-error`}
        message={validation.errorFor(id)}
      />
    </OrderCard>
  );
}
