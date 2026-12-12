'use client';

import { useState } from 'react';
import {
  ORDER_DESKTOP_STEPS,
  ORDER_DESKTOP_STEP_FIELDS,
  ORDER_STEPS,
  ORDER_STEP_FIELDS,
  type OrderStep,
} from '@/constants/commission';
import type { CommissionValidation } from './useCommissionValidation';

const scrollToSteps = (isDesktop: boolean) => {
  if (isDesktop) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  document
    .getElementById('order-steps')
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

export function useCommissionSteps(
  validation: CommissionValidation,
  isDesktop: boolean,
) {
  const [chosen, setChosen] = useState<OrderStep>('choices');
  const order: readonly OrderStep[] = isDesktop
    ? ORDER_DESKTOP_STEPS
    : ORDER_STEPS;
  const fields = isDesktop ? ORDER_DESKTOP_STEP_FIELDS : ORDER_STEP_FIELDS;
  const step = order.includes(chosen) ? chosen : 'choices';
  const index = order.indexOf(step);

  const goTo = (next: OrderStep) => {
    setChosen(next);
    scrollToSteps(isDesktop);
  };

  const showFirstError = () => {
    const invalidStep = order.find((candidate) =>
      fields[candidate].some(validation.hasError),
    );
    if (!invalidStep) return false;
    validation.reveal();
    const field = fields[invalidStep].find(validation.hasError);
    setChosen(invalidStep);
    if (field) requestAnimationFrame(() => validation.focusField(field));
    return true;
  };

  return {
    step,
    index,
    count: order.length,
    isFirst: index === 0,
    isLast: index === order.length - 1,
    goTo,
    showFirstError,
    next: () => {
      if (!validation.validateFields(fields[step])) return;
      goTo(order[index + 1]);
    },
    back: () => goTo(order[Math.max(0, index - 1)]),
  };
}
