'use client';

import { useTranslation } from '@hatohui/i18n';
import { EMPTY_VALUE } from '@/constants/commission';

export function useCommissionFormatters() {
  const { t, i18n } = useTranslation('art');

  return {
    date: (value: string | null) =>
      value ? new Date(value).toLocaleDateString(i18n.language) : EMPTY_VALUE,

    /** "Dec 8": day and month only, for dates close to now. */
    shortDate: (value: string | null) =>
      value
        ? new Date(value).toLocaleDateString(i18n.language, {
            month: 'short',
            day: 'numeric',
          })
        : EMPTY_VALUE,

    dateTime: (value: string | null) =>
      value
        ? new Date(value).toLocaleString(i18n.language, {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
        : EMPTY_VALUE,

    money: (amount: number | null, currency: string) =>
      amount == null
        ? EMPTY_VALUE
        : new Intl.NumberFormat(i18n.language, {
            style: 'currency',
            currency,
          }).format(amount / 100),

    range: (low: number | null, high: number | null, currency: string) => {
      if (low == null) return EMPTY_VALUE;
      const money = (amount: number) =>
        new Intl.NumberFormat(i18n.language, {
          style: 'currency',
          currency,
        }).format(amount / 100);
      if (high == null)
        return t('commission.form.estimateFrom', { price: money(low) });
      if (high === low) return money(low);
      return t('commission.form.estimateRange', {
        low: money(low),
        high: money(high),
      });
    },

    type: (commissionTypeKey: string | null, label?: string | null) =>
      commissionTypeKey
        ? t(`commission.type.${commissionTypeKey}.label`, {
            defaultValue: label ?? commissionTypeKey,
          })
        : EMPTY_VALUE,
  };
}
