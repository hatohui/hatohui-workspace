'use client';

import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { OrderSendError } from '../OrderSendError';
import { OrderTermsBlock } from '../OrderTermsBlock';

export function OrderTermsCard({
  order,
}: {
  order: ReturnType<typeof useCommissionOrder>;
}) {
  const { form, validation } = order;

  return (
    <div className="sticky top-24 space-y-6 self-start">
      <OrderTermsBlock form={form} validation={validation} />
      {form.hasSubmitError && <OrderSendError isSending={form.isSubmitting} />}
    </div>
  );
}
