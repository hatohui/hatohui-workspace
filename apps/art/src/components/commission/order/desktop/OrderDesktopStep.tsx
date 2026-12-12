'use client';

import { cn } from '@hatohui/ui';
import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { OrderFormSkeleton } from '../OrderFormSkeleton';
import { OrderIdeaCard } from '../OrderIdeaCard';
import { OrderReferencesCard } from '../OrderReferencesCard';
import { OrderDeadlineCard } from '../OrderDeadlineCard';
import { OrderVisibilityCard } from '../OrderVisibilityCard';
import { OrderAboutYouCard } from '../OrderAboutYouCard';
import { OrderChoicesPanel } from './OrderChoicesPanel';
import { OrderExamplesCard } from './OrderExamplesCard';
import { OrderDesktopReview } from './OrderDesktopReview';
import { OrderTermsCard } from './OrderTermsCard';

const SPLIT_CLASS = 'grid items-start gap-6 grid-cols-[minmax(0,1fr)_384px]';

export function OrderDesktopStep({
  order,
}: {
  order: ReturnType<typeof useCommissionOrder>;
}) {
  const { form, labels, validation, contact, steps, examples } = order;

  if (steps.step === 'choices') {
    if (form.pricing.isLoading) return <OrderFormSkeleton />;
    return (
      <div className={cn(order.hasExamples ? SPLIT_CLASS : 'max-w-[760px]')}>
        <OrderChoicesPanel form={form} labels={labels} />
        {order.hasExamples && <OrderExamplesCard gallery={examples} />}
      </div>
    );
  }

  if (steps.step === 'idea') {
    return (
      <div className={SPLIT_CLASS}>
        <OrderIdeaCard form={form} validation={validation} />
        <OrderReferencesCard form={form} />
      </div>
    );
  }

  if (steps.step === 'details') {
    return (
      <div className="grid grid-cols-2 items-stretch gap-6">
        <OrderDeadlineCard
          form={form}
          labels={labels}
          validation={validation}
        />
        <OrderVisibilityCard form={form} labels={labels} />
        <div className="col-span-2">
          <OrderAboutYouCard
            form={form}
            contact={contact}
            validation={validation}
            wide
          />
        </div>
      </div>
    );
  }

  return (
    <div className={SPLIT_CLASS}>
      <OrderDesktopReview order={order} />
      <OrderTermsCard order={order} />
    </div>
  );
}
