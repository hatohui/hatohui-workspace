'use client';

import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionContact } from '@/hooks/useCommissionContact';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { OrderReferencesCard } from './OrderReferencesCard';
import { OrderDeadlineCard } from './OrderDeadlineCard';
import { OrderVisibilityCard } from './OrderVisibilityCard';
import { OrderAboutYouCard } from './OrderAboutYouCard';
import { OrderFieldCard } from './OrderFieldCard';

export function OrderDetailsStep({
  form,
  contact,
  labels,
  validation,
}: {
  form: ReturnType<typeof useCommissionForm>;
  contact: ReturnType<typeof useCommissionContact>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
}) {
  return (
    <>
      <OrderReferencesCard form={form} />
      <OrderDeadlineCard form={form} labels={labels} validation={validation} />
      {form.layout.dates.map((field) => (
        <OrderFieldCard
          key={field.id}
          field={field}
          form={form}
          labels={labels}
          validation={validation}
        />
      ))}
      <OrderVisibilityCard form={form} labels={labels} />
      <OrderAboutYouCard
        form={form}
        contact={contact}
        validation={validation}
      />
    </>
  );
}
