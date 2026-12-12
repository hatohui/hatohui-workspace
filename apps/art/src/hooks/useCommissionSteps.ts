'use client';

import { useState } from 'react';
import {
  ORDER_STEPS,
  ORDER_STEP_FIELDS,
  type OrderStep,
} from '@/constants/commission';
import type { CommissionValidation } from './useCommissionValidation';

const scrollToSteps = () =>
  document
    .getElementById('order-steps')
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export function useCommissionSteps(validation: CommissionValidation) {
  const [step, setStep] = useState<OrderStep>('choices');
  const index = ORDER_STEPS.indexOf(step);

  const goTo = (next: OrderStep) => {
    setStep(next);
    scrollToSteps();
  };

  const showFirstError = () => {
    const invalidStep = ORDER_STEPS.find((candidate) =>
      ORDER_STEP_FIELDS[candidate].some(validation.hasError),
    );
    if (!invalidStep) return false;
    validation.reveal();
    const field = ORDER_STEP_FIELDS[invalidStep].find(validation.hasError);
    setStep(invalidStep);
    if (field) requestAnimationFrame(() => validation.focusField(field));
    return true;
  };

  return {
    step,
    index,
    isFirst: index === 0,
    isLast: index === ORDER_STEPS.length - 1,
    goTo,
    showFirstError,
    next: () => {
      if (!validation.validateFields(ORDER_STEP_FIELDS[step])) return;
      goTo(ORDER_STEPS[index + 1]);
    },
    back: () => goTo(ORDER_STEPS[Math.max(0, index - 1)]),
  };
}
