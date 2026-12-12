'use client';

import { useTranslation } from '@hatohui/i18n';
import type { OrderFormFieldDto } from '@hatohui/models';
import type { FormAnswer } from '@/lib/order-form';
import type { useCommissionPriceLabels } from './useCommissionPriceLabels';

type Labels = ReturnType<typeof useCommissionPriceLabels>;

/** Labels the template starts with, shown in the client's language. */
const DEFAULT_LABEL_KEYS: Record<string, string> = {
  Option: 'commission.form.optionLabel',
  'Add-ons': 'commission.form.addonsLabel',
  'Your idea': 'commission.form.ideaLabel',
  'When do you need it?': 'commission.order.when',
  References: 'commission.order.references',
  'About you': 'commission.order.aboutYou',
  'Post the finished piece in the gallery': 'commission.order.gallery',
  Terms: 'commission.order.terms',
};

/** A question's label, in the client's language when it's the template's. */
export function useOrderFieldLabel() {
  const { t } = useTranslation('art');

  return (field: OrderFormFieldDto | null, fallback = '') => {
    if (!field) return fallback;
    const key = DEFAULT_LABEL_KEYS[field.label];
    return key ? t(key) : field.label;
  };
}

export function useOrderFieldText(labels: Labels) {
  const { t, i18n } = useTranslation('art');
  const fieldLabel = useOrderFieldLabel();
  const label = (field: OrderFormFieldDto) => fieldLabel(field);

  /** Limits as a plain sentence, or null when the question has none. */
  const limits = (field: OrderFormFieldDto): string | null => {
    const { maxLength, maxFiles, min, max, unitAmount } = field.config;
    const parts: string[] = [];
    if (field.kind === 'NUMBER') {
      if (min != null && max != null)
        parts.push(t('commission.order.limits.between', { min, max }));
      else if (min != null)
        parts.push(t('commission.order.limits.atLeast', { min }));
      else if (max != null)
        parts.push(t('commission.order.limits.atMost', { max }));
      if (unitAmount)
        parts.push(
          t('commission.order.limits.each', {
            price: labels.money(unitAmount),
          }),
        );
    }
    if (maxLength && field.systemKey !== 'IDEA')
      parts.push(t('commission.order.limits.characters', { count: maxLength }));
    if (field.kind === 'IMAGES' && maxFiles)
      parts.push(t('commission.order.limits.images', { count: maxFiles }));
    return parts.length > 0 ? parts.join(' · ') : null;
  };

  const date = (value: string) =>
    new Date(`${value}T00:00:00`).toLocaleDateString(i18n.language, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

  /** The client's answer in a few words, or null when unanswered. */
  const answer = (
    field: OrderFormFieldDto,
    value: FormAnswer | undefined,
  ): string | null => {
    if (field.kind === 'CHECKBOX') {
      return value?.choiceIds?.length ? t('commission.order.yes') : null;
    }
    if (field.choices.length > 0) {
      const chosen = field.choices.filter((choice) =>
        value?.choiceIds?.includes(choice.id),
      );
      return chosen.length > 0
        ? chosen.map((choice) => choice.label).join(', ')
        : null;
    }
    if (field.kind === 'NUMBER')
      return value?.number != null ? String(value.number) : null;
    if (field.kind === 'DATE') return value?.date ? date(value.date) : null;
    return value?.text?.trim() || null;
  };

  return { label, limits, answer, date };
}
