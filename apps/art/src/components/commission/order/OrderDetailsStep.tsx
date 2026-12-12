'use client';

import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionContact } from '@/hooks/useCommissionContact';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { OrderReferencesCard } from './OrderReferencesCard';
import { OrderDeadlineCard } from './OrderDeadlineCard';
import { OrderVisibilityCard } from './OrderVisibilityCard';
import { OrderAboutYouCard } from './OrderAboutYouCard';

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
      <OrderVisibilityCard form={form} labels={labels} />
      <OrderAboutYouCard
        form={form}
        contact={contact}
        validation={validation}
      />
    </>
  );
}
