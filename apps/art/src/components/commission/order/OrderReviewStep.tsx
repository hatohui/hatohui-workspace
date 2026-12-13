'use client';

import { useTranslation } from '@hatohui/i18n';
import { useOrderFieldLabel } from '@/hooks/useOrderFieldText';
import type { OrderStep } from '@/constants/commission';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { useOrderReview } from '@/hooks/useOrderReview';
import { CommissionTermsCheckbox } from '../CommissionTermsCheckbox';
import { OrderCard } from './OrderCard';
import { OrderReviewSection } from './OrderReviewSection';
import { OrderSendError } from './OrderSendError';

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
  const fieldLabel = useOrderFieldLabel();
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
      <OrderCard
        title={fieldLabel(form.layout.terms, t('commission.order.terms'))}
      >
        <CommissionTermsCheckbox
          accepted={form.state.acceptedTerms}
          error={validation.errorFor('acceptTerms')}
          onChange={(value) => {
            form.update('acceptedTerms', value);
            validation.touch('acceptTerms');
          }}
        />
      </OrderCard>
      {form.hasSubmitError && <OrderSendError isSending={form.isSubmitting} />}
    </>
  );
}
