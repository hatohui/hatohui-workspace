'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { OrderCard } from './OrderCard';
import { OrderChoiceRow } from './OrderChoiceRow';

export function OrderOptionCard({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { t } = useTranslation('art');
  const { optionsForType, selectedOption } = form.pricing;

  if (optionsForType.length <= 1) return null;

  return (
    <OrderCard as="fieldset" title={t('commission.form.optionLabel')}>
      {optionsForType.map((option) => (
        <OrderChoiceRow
          key={option.key}
          type="radio"
          name="commissionOption"
          checked={selectedOption?.key === option.key}
          label={option.label}
          price={labels.optionPrice(option)}
          onChange={() => form.update('optionKey', option.key)}
        />
      ))}
    </OrderCard>
  );
}
