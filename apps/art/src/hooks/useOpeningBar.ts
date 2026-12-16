'use client';

import { useTranslation } from '@hatohui/i18n';
import { useMyCommissionOpenings } from '@hatohui/models';
import { isActive } from '@/lib/openings';

/** The short opening status shown beside the requests title. */
export function useOpeningBar() {
  const { t } = useTranslation('art');
  const list = useMyCommissionOpenings();
  const isLoading = list.isPending;
  const active = list.data?.data.find(isActive);
  const taken = active?.slotsTaken ?? 0;

  const slots = !active
    ? null
    : active.slotCap
      ? t('app.commissions.opening.slotsOfCap', {
          taken,
          cap: active.slotCap,
        })
      : t('app.commissions.opening.slotsTaken', { count: taken });

  return {
    isLoading,
    status: active?.status ?? 'CLOSED',
    slots,
  };
}
