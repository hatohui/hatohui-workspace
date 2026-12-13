'use client';

import { useTranslation } from '@hatohui/i18n';
import { DELIVERY_KEY } from '@/lib/quote-review';

/** A payment step's own name, or the one it goes by when it has none. */
export function usePaymentNames() {
  const { t } = useTranslation('art');
  return {
    of: (
      payment: { label: string | null; stageKey: string },
      index: number,
      count: number,
    ) => {
      const own = payment.label?.trim();
      if (own) return own;
      if (count === 1) return t('app.quote.payment');
      if (index === 0 && count > 1) return t('app.quote.deposit');
      if (index === count - 1 || payment.stageKey === DELIVERY_KEY)
        return t('app.quote.finalPayment');
      return t('app.quote.paymentN', { n: index + 1 });
    },
  };
}
