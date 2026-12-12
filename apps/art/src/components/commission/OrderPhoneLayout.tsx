'use client';

import type { CommissionOpeningDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import { FIELD_SCOPE_CLASS } from '@/constants/ui';
import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { OrderHero } from './order/OrderHero';
import { OrderStepper } from './order/OrderStepper';
import { OrderDraftNotice } from './order/OrderDraftNotice';
import { OrderExampleStrip } from './order/OrderExampleStrip';
import { OrderStepBody } from './order/OrderStepBody';
import { OrderPhoneBar } from './order/OrderPhoneBar';

export function OrderPhoneLayout({
  order,
  opening,
}: {
  order: ReturnType<typeof useCommissionOrder>;
  opening: CommissionOpeningDto | undefined;
}) {
  const { form, steps, summary, examples } = order;

  return (
    <>
      <OrderHero opening={opening} />
      <div className="mx-auto max-w-[640px] space-y-4 px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:px-10 sm:pt-8">
        <OrderStepper steps={steps} />
        {form.isDraftRestored && (
          <OrderDraftNotice onClear={() => order.setIsClearOpen(true)} />
        )}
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
    </>
  );
}
