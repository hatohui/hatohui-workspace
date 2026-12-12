'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { OrderCard } from './OrderCard';
import { OrderTypeChoices } from './OrderTypeChoices';

export function OrderTypeCard({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { t } = useTranslation('art');
  const { types } = form.pricing;

  if (types.length === 0) return null;

  return (
    <OrderCard as="fieldset" title={t('commission.form.commissionTypeLabel')}>
      <OrderTypeChoices form={form} labels={labels} />
    </OrderCard>
  );
}
