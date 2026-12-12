'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { OrderFormFieldDto } from '@hatohui/models';
import type { useCommissionForm } from './useCommissionForm';
import type { useCommissionPriceLabels } from './useCommissionPriceLabels';
import { useOrderFieldText } from './useOrderFieldText';

type Form = ReturnType<typeof useCommissionForm>;
type Labels = ReturnType<typeof useCommissionPriceLabels>;

export interface OrderChoiceSection {
  /** "type", or the question's id */
  key: string;
  title: string;
  summary: string;
  field: OrderFormFieldDto | null;
}

const joinParts = (parts: (string | null | undefined)[]) =>
  parts.filter(Boolean).join(' · ');

export function useOrderChoiceSections(form: Form, labels: Labels) {
  const { t } = useTranslation('art');
  const text = useOrderFieldText(labels);
  const { pricing, state, layout } = form;
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const type = pricing.types.find((row) => row.id === state.commissionTypeId);

  const fieldSummary = (field: OrderFormFieldDto) => {
    const answer = state.answers[field.id];
    const chosen = field.choices.filter((choice) =>
      answer?.choiceIds?.includes(choice.id),
    );
    if (chosen.length === 1 && field.kind !== 'CHECKBOX') {
      return joinParts([chosen[0].label, labels.choicePrice(chosen[0])]);
    }
    return (
      text.answer(field, answer) ??
      (field.kind === 'MULTI_CHOICE' || field.kind === 'CHECKBOX'
        ? t('commission.order.none')
        : '')
    );
  };

  const sections: OrderChoiceSection[] = [
    ...(pricing.needsType
      ? [
          {
            key: 'type',
            title: t('commission.form.commissionTypeLabel'),
            summary: type
              ? joinParts([labels.typeName(type), labels.typePrice(type)])
              : '',
            field: null,
          },
        ]
      : []),
    ...layout.priced.map((field) => ({
      key: field.id,
      title: text.label(field),
      summary: fieldSummary(field),
      field,
    })),
  ];

  const openKey =
    chosenKey === 'none' ? null : (chosenKey ?? sections[0]?.key ?? null);

  return {
    sections,
    openKey,
    open: (key: string) => setChosenKey(key),
    toggle: (key: string) => setChosenKey(openKey === key ? 'none' : key),
  };
}
