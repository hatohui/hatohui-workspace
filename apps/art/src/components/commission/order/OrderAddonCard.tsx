'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { OrderCard } from './OrderCard';
import { OrderChoiceRow } from './OrderChoiceRow';

export function OrderAddonCard({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { t } = useTranslation('art');
  const { addons } = form.pricing;
  const { addonKeys } = form.state;

  if (addons.length === 0) return null;

  return (
    <OrderCard as="fieldset" title={t('commission.form.addonsLabel')}>
      {addons.map((addon) => (
        <OrderChoiceRow
          key={addon.key}
          type="checkbox"
          name="addons"
          checked={addonKeys.includes(addon.key)}
          label={addon.label}
          price={labels.addonPrice(addon)}
          onChange={(checked) =>
            form.update(
              'addonKeys',
              checked
                ? [...addonKeys, addon.key]
                : addonKeys.filter((key) => key !== addon.key),
            )
          }
        />
      ))}
    </OrderCard>
  );
}
