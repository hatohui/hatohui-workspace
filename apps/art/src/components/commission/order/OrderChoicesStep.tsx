'use client';

import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { OrderTypeCard } from './OrderTypeCard';
import { OrderOptionCard } from './OrderOptionCard';
import { OrderAddonCard } from './OrderAddonCard';
import { OrderIdeaCard } from './OrderIdeaCard';
import { OrderFormSkeleton } from './OrderFormSkeleton';

export function OrderChoicesStep({
  form,
  labels,
  validation,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
}) {
  if (form.pricing.isLoading) return <OrderFormSkeleton />;

  return (
    <>
      <OrderTypeCard form={form} labels={labels} />
      <OrderOptionCard form={form} labels={labels} />
      <OrderAddonCard form={form} labels={labels} />
      <OrderIdeaCard form={form} validation={validation} />
    </>
  );
}
