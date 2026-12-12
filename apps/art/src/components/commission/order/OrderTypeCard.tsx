'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { OrderCard } from './OrderCard';
import { OrderChoiceRow } from './OrderChoiceRow';

export function OrderTypeCard({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { t } = useTranslation('art');
  const { types } = form.pricing;

  if (types.length === 0) return null;

  return (
    <OrderCard as="fieldset" title={t('commission.form.commissionTypeLabel')}>
      {types.map((type) => (
        <OrderChoiceRow
          key={type.id}
          type="radio"
          name="commissionType"
          checked={form.state.commissionTypeId === type.id}
          label={labels.typeName(type)}
          price={labels.typePrice(type)}
          note={
            form.state.commissionTypeId === type.id
              ? t(`commission.type.${type.key}.description`, {
                  defaultValue: '',
                })
              : undefined
          }
          onChange={() => {
            form.update('commissionTypeId', type.id);
            form.update('optionKey', '');
          }}
        />
      ))}
    </OrderCard>
  );
}
