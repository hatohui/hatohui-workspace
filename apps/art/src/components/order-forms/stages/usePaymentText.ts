'use client';

import { useTranslation } from '@hatohui/i18n';
import { PaymentAmountMode } from '@hatohui/models';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  DELIVERY_KEY,
  type EditorPayment,
  type StagePlanDoc,
} from '@/lib/stage-plan';

/** How a payment step and its stage read: "50%", "$40", "At Sketch". */
export function usePaymentText(money: OrderFormMoney) {
  const { t } = useTranslation('art');

  const amount = (step: Pick<EditorPayment, 'mode' | 'amount'>) =>
    step.mode === PaymentAmountMode.PERCENT
      ? t('app.orderForms.stages.percent', { percent: step.amount })
      : money.money(step.amount);

  const stageName = (doc: StagePlanDoc, stageKey: string) => {
    if (stageKey === DELIVERY_KEY) return t('app.orderForms.stages.delivery');
    const stage = doc.stages.find((item) => item.key === stageKey);
    return stage?.label.trim() || t('app.orderForms.stages.untitled');
  };

  return { amount, stageName };
}
