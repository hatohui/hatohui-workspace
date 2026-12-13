'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useClientPreferences } from '@/hooks/useClientPreferences';
import { OrderSettingSwitch } from './OrderSettingSwitch';

export function OrderGalleryConsentCard({
  preferences,
}: {
  preferences: ReturnType<typeof useClientPreferences>;
}) {
  const { t } = useTranslation('art');

  return (
    <OrderSettingSwitch
      id="order-gallery-post"
      title={t('orders.page.galleryPost')}
      hint={t('orders.page.galleryPostHint')}
      checked={preferences.allowGalleryPost}
      disabled={preferences.isSaving}
      onCheckedChange={preferences.setAllowGalleryPost}
    />
  );
}
