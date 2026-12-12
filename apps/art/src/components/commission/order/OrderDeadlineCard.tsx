'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { useOrderFieldLabel } from '@/hooks/useOrderFieldText';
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
  const fieldLabel = useOrderFieldLabel();
  const [isByDate, setIsByDate] = useState(form.state.deadline !== '');
  const field = form.layout.deadline;
  const error = validation.errorFor('deadline');
  const { rush: rushFee, isRush } = form.pricing;
  const rush = rushFee
    ? { amount: labels.money(rushFee.amount), days: rushFee.days }
    : null;

  if (!field) return null;

  const isRequired = field.required;
  const hasDate = isRequired || isByDate || form.state.deadline !== '';
  const dateField = (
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
  );

  return (
    <OrderCard
      as="fieldset"
      title={fieldLabel(field, t('commission.order.when'))}
      aside={
        isRequired && rush ? (
          <span className="nums text-[13px] text-text-2">
            {t('commission.order.rushNote', rush)}
          </span>
        ) : undefined
      }
    >
      {field.help && <p className="text-[13px] text-text-2">{field.help}</p>}
      {!isRequired && (
        <>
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
        </>
      )}
      {hasDate && (
        <div className="space-y-1.5 pt-1">
          {dateField}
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
