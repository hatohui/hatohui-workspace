'use client';

import { useTranslation } from '@hatohui/i18n';
import { ORDER_SKELETON_CARD_ROWS } from '@/constants/commission';
import { OrderCardSkeleton } from './OrderCardSkeleton';

export function OrderFormSkeleton() {
  const { t } = useTranslation('art');

  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">{t('common:loading')}</span>
      {ORDER_SKELETON_CARD_ROWS.map((rows, index) => (
        <OrderCardSkeleton key={index} rows={rows} />
      ))}
    </div>
  );
}
