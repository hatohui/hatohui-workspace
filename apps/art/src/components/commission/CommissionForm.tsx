'use client';

import { useTranslation } from '@hatohui/i18n';
import type { CommissionOpeningDto } from '@hatohui/models';
import { Button, cn } from '@hatohui/ui';
import { FIELD_SCOPE_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';
import { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { ImageViewer } from '@/components/shared/ImageViewer';
import { StateCard } from '@/components/shared/StateCard';
import { OrderHero } from './order/OrderHero';
import { OrderStepper } from './order/OrderStepper';
import { OrderDraftNotice } from './order/OrderDraftNotice';
import { OrderExamples } from './order/OrderExamples';
import { OrderExampleStrip } from './order/OrderExampleStrip';
import { OrderStepBody } from './order/OrderStepBody';
import { OrderSummary } from './order/OrderSummary';
import { OrderPhoneBar } from './order/OrderPhoneBar';
import { OrderClearDialog } from './order/OrderClearDialog';

export function CommissionForm({
  artistId,
  opening,
}: {
  artistId: string;
  opening: CommissionOpeningDto | undefined;
}) {
  const { t } = useTranslation('art');
  const order = useCommissionOrder(artistId);
  const { form, steps, summary, examples } = order;

  if (form.isSubmitted) {
    return (
      <div className="px-4 py-10 sm:px-10">
        <StateCard
          title={t('commission.form.success')}
          className="mx-auto max-w-2xl"
        />
      </div>
    );
  }

  return (
    <>
      <OrderHero opening={opening} />
      <div
        className={cn(
          'mx-auto grid gap-x-10 gap-y-6 px-4 pt-6 pb-6 sm:px-10 sm:pt-8 lg:pb-16',
          order.hasExamples
            ? 'max-w-[1440px] lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)]'
            : 'max-w-[640px]',
        )}
      >
        {order.hasExamples && (
          <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
            <OrderExamples gallery={examples} />
          </aside>
        )}
        <div className="min-w-0 space-y-4">
          <OrderStepper steps={steps} />
          {form.isDraftRestored && (
            <OrderDraftNotice onClear={() => order.setIsClearOpen(true)} />
          )}
          {steps.step === 'choices' &&
            order.hasExamples &&
            !examples.isLoading && (
              <div className="lg:hidden">
                <OrderExampleStrip gallery={examples} />
              </div>
            )}
          <form
            noValidate
            className={cn('space-y-4', FIELD_SCOPE_CLASS)}
            onSubmit={order.onSubmit}
          >
            <OrderStepBody order={order} />
            <OrderSummary
              summary={summary}
              steps={steps}
              isSending={form.isSubmitting}
              className="hidden lg:block"
            />
            <OrderPhoneBar
              summary={summary}
              steps={steps}
              isSending={form.isSubmitting}
            />
          </form>
          {!form.isDraftRestored && (
            <Button
              type="button"
              variant="ghost"
              className={cn(QUIET_BUTTON_CLASS, '-ml-3 hidden lg:inline-flex')}
              onClick={() => order.setIsClearOpen(true)}
            >
              {t('commission.form.clear')}
            </Button>
          )}
        </div>
      </div>
      <OrderClearDialog
        open={order.isClearOpen}
        onOpenChange={order.setIsClearOpen}
        onConfirm={order.clear}
      />
      <ImageViewer
        src={examples.viewer.src}
        alt={examples.title}
        caption={examples.viewer.caption}
        originalUrl={examples.viewer.originalUrl}
        onPrevious={examples.viewer.previous ?? undefined}
        onNext={examples.viewer.next ?? undefined}
        onClose={examples.viewer.close}
      />
    </>
  );
}
