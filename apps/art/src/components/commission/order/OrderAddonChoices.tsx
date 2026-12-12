'use client';

import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { OrderChoiceRow } from './OrderChoiceRow';

export function OrderAddonChoices({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { addons } = form.pricing;
  const { addonKeys } = form.state;

  if (addons.length === 0) return null;

  return (
    <>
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
    </>
  );
}
