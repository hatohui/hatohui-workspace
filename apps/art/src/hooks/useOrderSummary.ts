'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from './useCommissionForm';
import type { useCommissionPriceLabels } from './useCommissionPriceLabels';
import { useOrderFieldText } from './useOrderFieldText';

type Form = ReturnType<typeof useCommissionForm>;
type Labels = ReturnType<typeof useCommissionPriceLabels>;

export interface OrderSummaryLine {
  key: string;
  label: string;
  price: string;
}

export function useOrderSummary(form: Form, labels: Labels) {
  const { t } = useTranslation('art');
  const text = useOrderFieldText(labels);
  const { pricing, state, layout } = form;
  const type = pricing.types.find((row) => row.id === state.commissionTypeId);
  const typeName = type ? labels.typeName(type) : null;

  const lines: OrderSummaryLine[] = [];
  const basePrice = layout.form?.basePrice ?? 0;
  if (basePrice > 0) {
    lines.push({
      key: 'base',
      label: t('commission.order.startingPrice'),
      price: labels.money(basePrice),
    });
  }
  for (const field of layout.form?.fields ?? []) {
    const isAuto = layout.autoAnswered.includes(field);
    if (!isAuto && !layout.priced.includes(field)) continue;
    const answer = state.answers[field.id];
    if (field.kind === 'NUMBER') {
      const { unitAmount } = field.config;
      if (unitAmount && answer?.number) {
        lines.push({
          key: field.id,
          label: t('commission.order.times', {
            label: text.label(field),
            count: answer.number,
          }),
          price: labels.money(unitAmount * answer.number),
        });
      }
      continue;
    }
    const chosen = isAuto
      ? field.choices
      : field.choices.filter((choice) =>
          answer?.choiceIds?.includes(choice.id),
        );
    for (const choice of chosen) {
      const price = labels.choicePrice(choice);
      if (!price) continue;
      lines.push({
        key: `${field.id}-${choice.id}`,
        label: isAuto && typeName ? typeName : choice.label,
        price,
      });
    }
  }
  if (pricing.isRush && pricing.rush) {
    lines.push({
      key: 'rush',
      label: t('commission.order.rushFee'),
      price: labels.money(pricing.rush.amount),
    });
  }
  if (pricing.isPrivateFee && pricing.privateFee !== null) {
    lines.push({
      key: 'private',
      label: t('commission.order.privateFee'),
      price: labels.money(pricing.privateFee),
    });
  }

  const firstSingle = layout.priced.find(
    (field) => field.kind === 'SINGLE_CHOICE',
  );
  const subtitle = firstSingle
    ? text.answer(firstSingle, state.answers[firstSingle.id])
    : null;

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
    title: typeName,
    subtitle,
    lines,
    total,
    totalLabel:
      pricing.estimateMode === 'exact'
        ? t('commission.order.total')
        : t('commission.order.estimate'),
  };
}
