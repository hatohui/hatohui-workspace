'use client';

import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionContact } from '@/hooks/useCommissionContact';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { useOrderFieldLabel } from '@/hooks/useOrderFieldText';
import { CommissionIdentityFields } from '../CommissionIdentityFields';
import { IdentityMatchPrompt } from '../IdentityMatchPrompt';
import { ContactPointPicker } from '../ContactPointPicker';
import { OrderCard } from './OrderCard';

export function OrderAboutYouCard({
  form,
  contact,
  validation,
  wide = false,
}: {
  form: ReturnType<typeof useCommissionForm>;
  contact: ReturnType<typeof useCommissionContact>;
  validation: CommissionValidation;
  wide?: boolean;
}) {
  const { t } = useTranslation('art');
  const fieldLabel = useOrderFieldLabel();

  return (
    <OrderCard
      title={fieldLabel(form.layout.contact, t('commission.order.aboutYou'))}
    >
      <div
        className={cn(
          'grid items-start gap-4',
          wide ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-2',
        )}
      >
        <CommissionIdentityFields form={form} validation={validation} />
        <div className="col-span-full empty:hidden">
          <IdentityMatchPrompt form={form} />
        </div>
        <div
          className={cn(
            wide
              ? 'contents'
              : 'col-span-full grid grid-cols-1 gap-4 empty:hidden sm:grid-cols-2 [&>*:only-child]:col-span-full',
          )}
        >
          <ContactPointPicker contact={contact} validation={validation} />
        </div>
      </div>
    </OrderCard>
  );
}
