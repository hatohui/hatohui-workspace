'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { OrderCard } from './OrderCard';
import { OrderAddonChoices } from './OrderAddonChoices';

export function OrderAddonCard({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { t } = useTranslation('art');
  const { addons } = form.pricing;

  if (addons.length === 0) return null;

  return (
    <OrderCard as="fieldset" title={t('commission.form.addonsLabel')}>
      <OrderAddonChoices form={form} labels={labels} />
    </OrderCard>
  );
}
