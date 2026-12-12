'use client';

import { useTranslation } from '@hatohui/i18n';
import { ErrorState } from '@hatohui/ui';

export function OrderFormLoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation('art');

  return (
    <ErrorState
      message={t('commission.order.formLoadError')}
      retry={{ label: t('commission.order.retry'), onClick: onRetry }}
    />
  );
}
