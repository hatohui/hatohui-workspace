'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from './useCommissionForm';
import type { useCommissionPriceLabels } from './useCommissionPriceLabels';

type Form = ReturnType<typeof useCommissionForm>;
type Labels = ReturnType<typeof useCommissionPriceLabels>;

export interface OrderSummaryLine {
  key: string;
  label: string;
  price: string;
}

export function useOrderSummary(form: Form, labels: Labels) {
  const { t } = useTranslation('art');
  const { pricing, state } = form;
  const type = pricing.types.find((row) => row.id === state.commissionTypeId);
  const option = pricing.selectedOption;

  const lines: OrderSummaryLine[] = [
    ...(option
      ? [
          {
            key: 'option',
            label:
              pricing.optionsForType.length > 1 || !type
                ? option.label
                : labels.typeName(type),
            price: labels.optionPrice(option),
          },
        ]
      : []),
    ...pricing.addons
      .filter((addon) => state.addonKeys.includes(addon.key))
      .map((addon) => ({
        key: `addon-${addon.key}`,
        label: addon.label,
        price: labels.addonPrice(addon),
      })),
    ...(pricing.isRush && pricing.rushFee
      ? [
          {
            key: 'rush',
            label: t('commission.order.rushFee'),
            price: labels.money(pricing.rushFee.feeAmount),
          },
        ]
      : []),
    ...(pricing.isPrivateFee && pricing.privateFee !== null
      ? [
          {
            key: 'private',
            label: t('commission.order.privateFee'),
            price: labels.money(pricing.privateFee),
          },
        ]
      : []),
  ];

  const total =
    pricing.estimate === null
      ? null
      : pricing.estimateMode === 'range' && pricing.estimateHigh != null
        ? t('commission.form.estimateRange', {
            low: labels.money(pricing.estimate),
            high: labels.money(pricing.estimateHigh),
          })
        : pricing.estimateMode === 'from'
          ? t('commission.form.estimateFrom', {
              price: labels.money(pricing.estimate),
            })
          : labels.money(pricing.estimate);

  return {
    title: type ? labels.typeName(type) : null,
    subtitle: option && pricing.optionsForType.length > 1 ? option.label : null,
    lines,
    total,
    totalLabel:
      pricing.estimateMode === 'exact'
        ? t('commission.order.total')
        : t('commission.order.estimate'),
  };
}
