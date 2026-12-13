'use client';

import { Check, Plus, TriangleAlert } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { PaymentAmountMode } from '@hatohui/models';
import { Button, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  STAGE_PLAN_LIMITS,
  sortPayments,
  type EditorPayment,
  type PaymentCheck,
  type StagePlanDoc,
} from '@/lib/stage-plan';
import { PaymentStepPopover } from './PaymentStepPopover';
import { usePaymentText } from './usePaymentText';

export interface PaymentActions {
  openId: string | null;
  setOpenId: (id: string | null) => void;
  change: (
    step: EditorPayment,
    patch: Partial<EditorPayment>,
    target: string,
  ) => void;
  remove: (step: EditorPayment) => void;
  add: () => void;
}

/** The share of each quote that is paid so far, step by step. */
function PaymentBar({ steps }: { steps: EditorPayment[] }) {
  const percents = steps
    .filter((step) => step.mode === PaymentAmountMode.PERCENT)
    .map((step) => step.amount);
  const total = percents.reduce((sum, value) => sum + value, 0);
  const scale = Math.max(total, STAGE_PLAN_LIMITS.percent);
  return (
    <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full">
      {percents.map((value, index) => (
        <span
          key={index}
          className="h-full bg-primary first:rounded-l-full"
          style={{ width: `${(value / scale) * 100}%` }}
        />
      ))}
      <span className="h-full flex-1 rounded-r-full bg-tint-coral" />
    </div>
  );
}

function CheckLine({
  check,
  fixedTotal,
}: {
  check: PaymentCheck;
  fixedTotal: string;
}) {
  const { t } = useTranslation('art');
  const percent = STAGE_PLAN_LIMITS.percent;
  switch (check.kind) {
    case 'ok':
      return (
        <p className="flex items-center gap-2 text-[13px] text-text-2">
          <Check aria-hidden className="size-4" />
          {t('app.orderForms.stages.payments.ok')}
        </p>
      );
    case 'fixed':
      return (
        <p className="nums text-[13px] text-text-2">
          {check.percent > 0
            ? t('app.orderForms.stages.payments.mixed', {
                percent: check.percent,
                fixed: fixedTotal,
              })
            : t('app.orderForms.stages.payments.fixedOnly', {
                fixed: fixedTotal,
              })}
        </p>
      );
    case 'short':
    case 'over':
      return (
        <p
          role="status"
          className="nums flex items-start gap-2 text-[13px] text-destructive"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {check.kind === 'short'
            ? t('app.orderForms.stages.payments.short', {
                percent: check.percent,
                missing: percent - check.percent,
              })
            : t('app.orderForms.stages.payments.over', {
                percent: check.percent,
                extra: check.percent - percent,
              })}
        </p>
      );
    default:
      return null;
  }
}

/** What clients pay at each stage, and whether it adds up. */
export function StagePaymentsPanel({
  doc,
  check,
  money,
  actions,
}: {
  doc: StagePlanDoc;
  check: PaymentCheck;
  money: OrderFormMoney;
  actions: PaymentActions;
}) {
  const { t } = useTranslation('art');
  const text = usePaymentText(money);
  const steps = sortPayments(doc);
  const canAdd = steps.length < STAGE_PLAN_LIMITS.payments;
  const fixedTotal = money.money(
    steps
      .filter((step) => step.mode === PaymentAmountMode.FIXED)
      .reduce((sum, step) => sum + step.amount, 0),
  );

  return (
    <section
      aria-labelledby="stage-payments-title"
      className={cn(CARD_CLASS, 'space-y-4 p-5')}
    >
      <h2
        id="stage-payments-title"
        className="text-[13px] font-medium text-text-2"
      >
        {t('app.orderForms.stages.payments.title')}
      </h2>

      {steps.length === 0 ? (
        <>
          <p className="text-[15px] text-text-2">
            {t('app.orderForms.stages.payments.none')}
          </p>
          <Button
            type="button"
            variant="ghost"
            onClick={actions.add}
            className={cn(QUIET_BUTTON_CLASS, '-ml-3')}
          >
            <Plus aria-hidden />
            {t('app.orderForms.stages.payments.addFirst')}
          </Button>
        </>
      ) : (
        <>
          <PaymentBar steps={steps} />
          <ul className="-mx-2">
            {steps.map((step) => (
              <li key={step.id}>
                <PaymentStepPopover
                  open={actions.openId === `panel:${step.id}`}
                  onOpenChange={(open) =>
                    actions.setOpenId(open ? `panel:${step.id}` : null)
                  }
                  step={step}
                  doc={doc}
                  money={money}
                  onChange={(patch, target) =>
                    actions.change(step, patch, target)
                  }
                  onRemove={() => actions.remove(step)}
                >
                  <button
                    type="button"
                    className="nums flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 text-left text-[15px] hover:bg-sunken focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="min-w-0 truncate">
                      {t('app.orderForms.stages.payments.at', {
                        stage: text.stageName(doc, step.stageKey),
                      })}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 font-semibold',
                        !step.amount && 'text-destructive',
                      )}
                    >
                      {step.amount
                        ? text.amount(step)
                        : t('app.orderForms.stages.payments.noAmount')}
                    </span>
                  </button>
                </PaymentStepPopover>
              </li>
            ))}
          </ul>
          <div className="space-y-4 border-t border-border pt-4">
            <CheckLine check={check} fixedTotal={fixedTotal} />
            {canAdd && (
              <Button
                type="button"
                variant="outline"
                onClick={actions.add}
                className={cn(OUTLINE_BUTTON_CLASS, 'w-full')}
              >
                {t('app.orderForms.stages.payments.add')}
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
