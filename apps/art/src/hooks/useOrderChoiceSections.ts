'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from './useCommissionForm';
import type { useCommissionPriceLabels } from './useCommissionPriceLabels';

type Form = ReturnType<typeof useCommissionForm>;
type Labels = ReturnType<typeof useCommissionPriceLabels>;

export type OrderChoiceKey = 'type' | 'option' | 'addons';

export interface OrderChoiceSection {
  key: OrderChoiceKey;
  title: string;
  summary: string;
}

const joinParts = (parts: (string | null | undefined)[]) =>
  parts.filter(Boolean).join(' · ');

export function useOrderChoiceSections(form: Form, labels: Labels) {
  const { t } = useTranslation('art');
  const { pricing, state } = form;
  const [chosenKey, setChosenKey] = useState<OrderChoiceKey | 'none' | null>(
    null,
  );
  const type = pricing.types.find((row) => row.id === state.commissionTypeId);
  const option = pricing.selectedOption;
  const pickedAddons = pricing.addons.filter((addon) =>
    state.addonKeys.includes(addon.key),
  );

  const sections: OrderChoiceSection[] = [
    ...(pricing.types.length > 0
      ? [
          {
            key: 'type' as const,
            title: t('commission.form.commissionTypeLabel'),
            summary: type
              ? joinParts([labels.typeName(type), labels.typePrice(type)])
              : '',
          },
        ]
      : []),
    ...(pricing.optionsForType.length > 1
      ? [
          {
            key: 'option' as const,
            title: t('commission.form.optionLabel'),
            summary: option
              ? joinParts([option.label, labels.optionPrice(option)])
              : '',
          },
        ]
      : []),
    ...(pricing.addons.length > 0
      ? [
          {
            key: 'addons' as const,
            title: t('commission.form.addonsLabel'),
            summary:
              pickedAddons.length === 0
                ? t('commission.order.none')
                : pickedAddons.length === 1
                  ? joinParts([
                      pickedAddons[0].label,
                      labels.addonPrice(pickedAddons[0]),
                    ])
                  : pickedAddons.map((addon) => addon.label).join(', '),
          },
        ]
      : []),
  ];

  const openKey =
    chosenKey === 'none' ? null : (chosenKey ?? sections[0]?.key ?? null);

  return {
    sections,
    openKey,
    toggle: (key: OrderChoiceKey) =>
      setChosenKey(openKey === key ? 'none' : key),
  };
}
