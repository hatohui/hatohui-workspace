'use client';

import { useTranslation } from '@hatohui/i18n';
import { Label, RichTextField, cn } from '@hatohui/ui';
import { CARD_TITLE_CLASS } from '@/constants/ui';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { CommissionFieldError } from '../CommissionFieldError';
import { OrderCard } from './OrderCard';

export function OrderIdeaCard({
  form,
  validation,
}: {
  form: ReturnType<typeof useCommissionForm>;
  validation: CommissionValidation;
}) {
  const { t } = useTranslation('art');
  const error = validation.errorFor('idea');

  return (
    <OrderCard>
      <div className="space-y-3" onBlur={validation.touchOnLeave('idea')}>
        <Label htmlFor="idea" required className={CARD_TITLE_CLASS}>
          {t('commission.form.ideaLabel')}
        </Label>
        <RichTextField
          id="idea"
          value={form.state.idea}
          placeholder={t('commission.order.ideaPlaceholder')}
          className={cn(error && 'border-destructive')}
          onChange={(value) => form.update('idea', value)}
        />
        <CommissionFieldError id="idea-error" message={error} />
      </div>
    </OrderCard>
  );
}
