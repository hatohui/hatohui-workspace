'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { OrderCard } from './OrderCard';
import { OrderOptionChoices } from './OrderOptionChoices';

export function OrderOptionCard({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { t } = useTranslation('art');
  const { optionsForType } = form.pricing;

  if (optionsForType.length <= 1) return null;

  return (
    <OrderCard as="fieldset" title={t('commission.form.optionLabel')}>
      <OrderOptionChoices form={form} labels={labels} />
    </OrderCard>
  );
}
