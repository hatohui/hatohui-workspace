'use client';

import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { FIELD_SCOPE_CLASS } from '@/constants/ui';
import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { OrderTitle } from './order/OrderTitle';
import { OrderBarProgress } from './order/desktop/OrderBarProgress';
import { OrderDraftNotice } from './order/OrderDraftNotice';
import { OrderMoreNote } from './order/OrderMoreNote';
import { OrderExampleStrip } from './order/OrderExampleStrip';
import { OrderStepBody } from './order/OrderStepBody';
import { OrderPhoneBar } from './order/OrderPhoneBar';

export function OrderPhoneLayout({
  order,
}: {
  order: ReturnType<typeof useCommissionOrder>;
}) {
  const { t } = useTranslation('art');
  const { form, steps, summary, examples } = order;

  return (
    <div className="mx-auto max-w-[640px] space-y-4 px-4 pt-5 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:px-10 sm:pt-8">
      <div className="space-y-1">
        <OrderTitle title={summary.title ?? t('commission.form.title')} />
        <nav
          id="order-steps"
          aria-label={t('commission.order.steps.label')}
          className="scroll-mt-24 pt-2"
        >
          <OrderBarProgress steps={steps} stacked />
        </nav>
      </div>
      {form.isDraftRestored && (
        <OrderDraftNotice
          onClear={() => order.setIsClearOpen(true)}
          onDismiss={form.dismissDraftNotice}
        />
      )}
      <OrderMoreNote form={form} />
      {steps.step === 'choices' && order.hasExamples && (
        <OrderExampleStrip gallery={examples} />
      )}
      <form
        noValidate
        className={cn('space-y-4', FIELD_SCOPE_CLASS)}
        onSubmit={order.onSubmit}
      >
        <OrderStepBody order={order} />
        <OrderPhoneBar
          summary={summary}
          steps={steps}
          isSending={form.isSubmitting}
        />
      </form>
    </div>
  );
}
