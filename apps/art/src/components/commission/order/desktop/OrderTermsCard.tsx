'use client';

import { useTranslation } from '@hatohui/i18n';
import { useOrderFieldLabel } from '@/hooks/useOrderFieldText';
import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { CommissionTermsCheckbox } from '../../CommissionTermsCheckbox';
import { OrderCard } from '../OrderCard';
import { OrderSendError } from '../OrderSendError';

export function OrderTermsCard({
  order,
}: {
  order: ReturnType<typeof useCommissionOrder>;
}) {
  const { t } = useTranslation('art');
  const fieldLabel = useOrderFieldLabel();
  const { form, validation } = order;

  return (
    <div className="sticky top-24 space-y-6 self-start">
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
    </div>
  );
}
