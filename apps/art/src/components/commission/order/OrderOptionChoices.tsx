'use client';

import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { OrderChoiceRow } from './OrderChoiceRow';

export function OrderOptionChoices({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { optionsForType, selectedOption } = form.pricing;

  if (optionsForType.length <= 1) return null;

  return (
    <>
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
    </>
  );
}
