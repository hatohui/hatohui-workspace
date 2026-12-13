'use client';

import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { OrderChoicesStep } from './OrderChoicesStep';
import { OrderDetailsStep } from './OrderDetailsStep';
import { OrderIdeaStep } from './OrderIdeaStep';
import { OrderReviewStep } from './OrderReviewStep';

export function OrderStepBody({
  order,
}: {
  order: ReturnType<typeof useCommissionOrder>;
}) {
  const { form, contact, labels, validation, steps } = order;

  if (steps.step === 'choices') {
    return (
      <OrderChoicesStep form={form} labels={labels} validation={validation} />
    );
  }

  if (steps.step === 'idea') {
    return (
      <OrderIdeaStep form={form} labels={labels} validation={validation} />
    );
  }

  if (steps.step === 'details') {
    return (
      <OrderDetailsStep
        form={form}
        contact={contact}
        labels={labels}
        validation={validation}
      />
    );
  }

  return (
    <OrderReviewStep
      form={form}
      labels={labels}
      validation={validation}
      onEdit={steps.goTo}
    />
  );
}
