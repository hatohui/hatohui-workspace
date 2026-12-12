'use client';

import { useTranslation } from '@hatohui/i18n';
import { CARD_CLASS } from '@/constants/ui';
import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { useOrderReview } from '@/hooks/useOrderReview';
import { OrderReviewSection } from '../OrderReviewSection';
import { OrderReviewReferences } from './OrderReviewReferences';

export function OrderDesktopReview({
  order,
}: {
  order: ReturnType<typeof useCommissionOrder>;
}) {
  const { t } = useTranslation('art');
  const { form, labels, steps } = order;
  const review = useOrderReview(form, labels);

  return (
    <div className={`${CARD_CLASS} divide-y divide-edge px-6 py-6`}>
      <OrderReviewSection
        title={t('commission.order.steps.choices')}
        rows={review.choices}
        onEdit={() => steps.goTo('choices')}
      />
      <OrderReviewSection
        title={t('commission.order.steps.idea')}
        rows={review.idea}
        onEdit={() => steps.goTo('idea')}
        renderValue={(row) =>
          row.key === 'references' && review.hasReferences ? (
            <OrderReviewReferences
              files={form.files}
              links={form.state.referenceLinks}
            />
          ) : null
        }
      />
      <OrderReviewSection
        title={t('commission.order.steps.details')}
        rows={review.details}
        onEdit={() => steps.goTo('details')}
      />
    </div>
  );
}
