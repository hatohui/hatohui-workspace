'use client';

import { Check, CircleAlert, Split, Undo2 } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { QuoteDueSteps, QuoteOrderStepDto } from '@hatohui/models';
import { Button, cn } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import { DELIVERY_KEY, paidSoFar, stepsAfterPrice } from '@/lib/quote-review';
import { usePaymentNames } from './usePaymentNames';

/**
 * Payment steps once one is paid. Paid steps stay; when the price no longer
 * matches the steps, the steps still due can take what is left of it.
 */
export function QuoteLockedPayments({
  steps,
  quote,
  dueSteps,
  belowPaid,
  money,
  disabled,
  onDueSteps,
}: {
  steps: QuoteOrderStepDto[];
  /** The price in the box, or null while it is empty. */
  quote: number | null;
  dueSteps: QuoteDueSteps;
  belowPaid: boolean;
  money: OrderFormMoney;
  disabled: boolean;
  onDueSteps: (due: QuoteDueSteps) => void;
}) {
  const { t, i18n } = useTranslation('art');
  const names = usePaymentNames();
  const paid = paidSoFar(steps);
  const total = steps.reduce((sum, step) => sum + step.amount, 0);
  const mismatch = quote != null && quote !== total && !belowPaid;
  const spread = mismatch && dueSteps === 'SPREAD';
  const after =
    spread && quote != null
      ? stepsAfterPrice(steps, quote, 'SPREAD')
      : { amounts: steps.map((step) => step.amount), extra: 0 };
  const rest = quote != null ? Math.max(0, quote - paid) : 0;
  const allPaid = steps.every((step) => step.paidAt);

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-edge border-y border-edge">
        {steps.map((step, index) => {
          const amount = after.amounts[index];
          const changed = amount !== step.amount;
          return (
            <li
              key={step.id}
              className="flex min-h-12 items-center justify-between gap-4 py-2.5"
            >
              <span className="min-w-0">
                <span
                  className={cn(
                    'block text-[15px]',
                    step.paidAt && 'text-text-2',
                  )}
                >
                  {names.of(step, index, steps.length)}
                </span>
                {step.paidAt && (
                  <span className="nums flex items-center gap-1 text-[13px] text-text-2">
                    <Check aria-hidden className="size-3.5" />
                    {t('app.quote.locked.paidOn', {
                      date: new Date(step.paidAt).toLocaleDateString(
                        i18n.language,
                        { month: 'short', day: 'numeric' },
                      ),
                    })}
                  </span>
                )}
              </span>
              <span className="nums flex shrink-0 items-baseline gap-2 text-[15px]">
                {changed && (
                  <span className="text-[13px] text-text-2">
                    {t('app.quote.locked.was', {
                      amount: money.money(step.amount),
                    })}
                  </span>
                )}
                <span
                  className={cn(
                    'font-semibold',
                    step.paidAt && 'font-medium text-text-2',
                  )}
                >
                  {money.money(amount)}
                </span>
              </span>
            </li>
          );
        })}
        {after.extra > 0 && (
          <li className="flex min-h-12 items-center justify-between gap-4 py-2.5">
            <span className="min-w-0 text-[15px]">
              {names.of(
                { label: null, stageKey: DELIVERY_KEY },
                steps.length,
                steps.length + 1,
              )}
              <span className="ml-2 rounded-full bg-tint-coral px-2 py-0.5 text-[12px] font-semibold text-tint-coral-foreground">
                {t('app.quote.locked.new')}
              </span>
            </span>
            <span className="nums shrink-0 text-[15px] font-semibold">
              {money.money(after.extra)}
            </span>
          </li>
        )}
      </ul>

      {belowPaid && (
        <p className="flex items-center gap-1.5 text-[13px] text-destructive">
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {t('app.quote.locked.belowPaid', { amount: money.money(paid) })}
        </p>
      )}

      <div aria-live="polite">
        {mismatch && quote != null && !spread && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-tint-coral/50 px-4 py-3">
            <p className="nums min-w-0 text-[14px] font-medium">
              {t('app.quote.locked.addsUpTo', {
                total: money.money(total),
                price: money.money(quote),
              })}
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              onClick={() => onDueSteps('SPREAD')}
              className={cn(OUTLINE_BUTTON_CLASS, 'max-sm:w-full')}
            >
              <Split aria-hidden />
              {allPaid
                ? t('app.quote.locked.addStep', { amount: money.money(rest) })
                : t('app.quote.locked.spread', { amount: money.money(rest) })}
            </Button>
          </div>
        )}
        {spread && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="nums min-w-0 text-[14px] text-text-2">
              {allPaid
                ? t('app.quote.locked.addedStep')
                : t('app.quote.locked.spreadDone', {
                    amount: money.money(rest),
                  })}
            </p>
            <Button
              type="button"
              variant="ghost"
              disabled={disabled}
              onClick={() => onDueSteps('KEEP')}
              className={QUIET_BUTTON_CLASS}
            >
              <Undo2 aria-hidden />
              {t('app.quote.locked.undo')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
