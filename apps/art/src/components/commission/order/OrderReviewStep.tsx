'use client';

import { useTranslation } from '@hatohui/i18n';
import type { OrderStep } from '@/constants/commission';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { useOrderReview } from '@/hooks/useOrderReview';
import { OrderCard } from './OrderCard';
import { OrderReviewSection } from './OrderReviewSection';
import { OrderSendError } from './OrderSendError';
import { OrderTermsBlock } from './OrderTermsBlock';

export function OrderReviewStep({
  form,
  labels,
  validation,
  onEdit,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
  onEdit: (step: OrderStep) => void;
}) {
  const { t } = useTranslation('art');
  const review = useOrderReview(form, labels);

  return (
    <>
      <OrderCard>
        <div className="divide-y divide-edge">
          <OrderReviewSection
            title={t('commission.order.steps.choices')}
            rows={review.choices}
            onEdit={() => onEdit('choices')}
          />
          <OrderReviewSection
            title={t('commission.order.steps.idea')}
            rows={review.idea}
            onEdit={() => onEdit('idea')}
          />
          <OrderReviewSection
            title={t('commission.order.steps.details')}
            rows={review.details}
            onEdit={() => onEdit('details')}
          />
        </div>
      </OrderCard>
      <OrderTermsBlock form={form} validation={validation} />
      {form.hasSubmitError && <OrderSendError isSending={form.isSubmitting} />}
    </>
  );
}
