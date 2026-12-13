'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { useOrderFieldLabel } from '@/hooks/useOrderFieldText';
import { OrderCard } from './OrderCard';
import { OrderSwitchRow } from './OrderSwitchRow';

export function OrderVisibilityCard({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { t } = useTranslation('art');
  const fieldLabel = useOrderFieldLabel();
  const { privateFee, allowGalleryPost } = form.pricing;

  return (
    <OrderCard title={t('commission.order.visibility')}>
      <div className="divide-y divide-edge">
        <OrderSwitchRow
          label={t('commission.order.queue')}
          checked={form.state.isPublic}
          onChange={(value) => form.update('isPublic', value)}
        />
        <OrderSwitchRow
          label={fieldLabel(form.layout.gallery, t('commission.order.gallery'))}
          note={
            privateFee !== null
              ? t('commission.order.galleryFeeNote', {
                  amount: labels.money(privateFee),
                })
              : undefined
          }
          checked={allowGalleryPost}
          onChange={(value) => form.update('allowGalleryPost', value)}
        />
      </div>
    </OrderCard>
  );
}
