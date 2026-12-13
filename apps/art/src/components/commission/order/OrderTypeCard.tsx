'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { CommissionFieldError } from '../CommissionFieldError';
import { OrderCard } from './OrderCard';
import { OrderTypeChoices } from './OrderTypeChoices';

export function OrderTypeCard({
  form,
  labels,
  validation,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
}) {
  const { t } = useTranslation('art');
  const { types } = form.pricing;

  if (types.length === 0) return null;

  return (
    <OrderCard as="fieldset" title={t('commission.form.commissionTypeLabel')}>
      <OrderTypeChoices form={form} labels={labels} />
      <CommissionFieldError
        id="commissionType-error"
        message={validation.errorFor('commissionType')}
      />
    </OrderCard>
  );
}
