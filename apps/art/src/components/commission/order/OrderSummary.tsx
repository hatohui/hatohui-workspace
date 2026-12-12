'use client';

import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import type { useCommissionSteps } from '@/hooks/useCommissionSteps';
import type { useOrderSummary } from '@/hooks/useOrderSummary';
import { OrderSummaryLines } from './OrderSummaryLines';
import { OrderStepActions } from './OrderStepActions';

export function OrderSummary({
  summary,
  steps,
  isSending,
  className,
}: {
  summary: ReturnType<typeof useOrderSummary>;
  steps: ReturnType<typeof useCommissionSteps>;
  isSending: boolean;
  className?: string;
}) {
  const { t } = useTranslation('art');

  return (
    <section
      aria-labelledby="order-summary-title"
      className={cn(CARD_CLASS, 'space-y-5 p-5 sm:p-6', className)}
    >
      <h2
        id="order-summary-title"
        className="text-[13px] font-semibold text-text-2"
      >
        {t('commission.order.summary')}
      </h2>
      <OrderSummaryLines summary={summary} />
      <OrderStepActions steps={steps} isSending={isSending} />
    </section>
  );
}
