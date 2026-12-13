'use client';

import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { OrderFieldCard } from './OrderFieldCard';
import { OrderIdeaCard } from './OrderIdeaCard';
import { OrderReferencesCard } from './OrderReferencesCard';

export function OrderIdeaStep({
  form,
  labels,
  validation,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
}) {
  return (
    <>
      <OrderIdeaCard form={form} validation={validation} />
      {form.layout.questions.map((field) => (
        <OrderFieldCard
          key={field.id}
          field={field}
          form={form}
          labels={labels}
          validation={validation}
        />
      ))}
      <OrderReferencesCard form={form} />
    </>
  );
}
