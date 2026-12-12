'use client';

import type { OrderFormFieldDto } from '@hatohui/models';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { OrderTypeCard } from './OrderTypeCard';
import { OrderIdeaCard } from './OrderIdeaCard';
import { OrderFieldCard } from './OrderFieldCard';
import { OrderFormSkeleton } from './OrderFormSkeleton';
import { OrderFormLoadError } from './OrderFormLoadError';

export function OrderChoicesStep({
  form,
  labels,
  validation,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
}) {
  const { pricing, layout } = form;

  if (pricing.isLoading) return <OrderFormSkeleton />;

  const fieldCard = (field: OrderFormFieldDto) => (
    <OrderFieldCard
      key={field.id}
      field={field}
      form={form}
      labels={labels}
      validation={validation}
    />
  );

  return (
    <>
      <OrderTypeCard form={form} labels={labels} validation={validation} />
      {pricing.isError ? (
        <OrderFormLoadError onRetry={pricing.retry} />
      ) : (
        <>
          {layout.priced.map(fieldCard)}
          <OrderIdeaCard form={form} validation={validation} />
          {layout.questions.map(fieldCard)}
        </>
      )}
    </>
  );
}
