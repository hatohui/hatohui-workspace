'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { DateField } from '@/components/shared/DateField';
import { CommissionFieldError } from '../CommissionFieldError';
import { OrderCard } from './OrderCard';
import { OrderChoiceRow } from './OrderChoiceRow';

export function OrderDeadlineCard({
  form,
  labels,
  validation,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
}) {
  const { t } = useTranslation('art');
  const [isByDate, setIsByDate] = useState(form.state.deadline !== '');
  const error = validation.errorFor('deadline');
  const { rushFee, isRush } = form.pricing;
  const rush = rushFee?.enabled
    ? { amount: labels.money(rushFee.feeAmount), days: rushFee.thresholdDays }
    : null;
  const hasDate = isByDate || form.state.deadline !== '';

  return (
    <OrderCard as="fieldset" title={t('commission.order.when')}>
      <OrderChoiceRow
        type="radio"
        name="deadlineChoice"
        checked={!hasDate}
        label={t('commission.order.noRush')}
        onChange={() => {
          setIsByDate(false);
          form.update('deadline', '');
        }}
      />
      <OrderChoiceRow
        type="radio"
        name="deadlineChoice"
        checked={hasDate}
        label={t('commission.order.byDate')}
        price={rush ? t('commission.order.rushNote', rush) : null}
        onChange={() => setIsByDate(true)}
      />
      {hasDate && (
        <div className="space-y-1.5 pt-1">
          <DateField
            id="deadline"
            value={form.state.deadline}
            minDate={form.earliestDeadline}
            invalid={Boolean(error)}
            onChange={(value) => {
              form.update('deadline', value);
              validation.touch('deadline');
            }}
          />
          {error ? (
            <CommissionFieldError id="deadline-error" message={error} />
          ) : (
            rush &&
            isRush && (
              <p className="text-[13px] text-text-2">
                {t('commission.order.rushApplied', rush)}
              </p>
            )
          )}
        </div>
      )}
    </OrderCard>
  );
}
