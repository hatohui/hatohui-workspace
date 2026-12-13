'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useClientPreferences } from '@/hooks/useClientPreferences';
import { OrderSettingSwitch } from './OrderSettingSwitch';

export function OrderQueueVisibilityCard({
  preferences,
}: {
  preferences: ReturnType<typeof useClientPreferences>;
}) {
  const { t } = useTranslation('art');

  return (
    <OrderSettingSwitch
      id="order-public-queue"
      title={t('orders.settings.publicQueue')}
      hint={t('orders.settings.publicQueueHint')}
      checked={preferences.isPublic}
      disabled={preferences.isSaving}
      onCheckedChange={preferences.setPublic}
    />
  );
}
