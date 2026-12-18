'use client';

import { useId } from 'react';
import { Check, CircleAlert } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { QuoteDueSteps, QuoteOrderStepDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import { DELIVERY_KEY, paidSoFar, stepsAfterPrice } from '@/lib/quote-review';
import { usePaymentNames } from './usePaymentNames';

const CHOICES: QuoteDueSteps[] = ['SPREAD', 'KEEP'];

/**
 * Payment steps once one is paid: paid steps stay, and a new price either
 * spreads over the steps still due or leaves them as they are.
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
  const { t } = useTranslation('art');
  const names = usePaymentNames();
  const groupId = useId();
  const paid = paidSoFar(steps);
  const total = steps.reduce((sum, step) => sum + step.amount, 0);
  const priceChanged = quote != null && quote !== total && !belowPaid;
  const after = priceChanged
    ? stepsAfterPrice(steps, quote, dueSteps)
    : { amounts: steps.map((step) => step.amount), extra: 0 };

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-edge border-y border-edge">
        {steps.map((step, index) => {
          const amount = after.amounts[index];
          const changed = amount !== step.amount;
          return (
            <li
              key={step.id}
              className="flex min-h-12 items-center justify-between gap-4 py-2.5"
            >
              <span
                className={cn(
                  'min-w-0 text-[15px]',
                  step.paidAt && 'text-text-2',
                )}
              >
                {names.of(step, index, steps.length)}
              </span>
              <span className="nums flex shrink-0 items-center gap-2 text-[15px]">
                {step.paidAt ? (
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-text-2">
                    <Check aria-hidden className="size-3.5" />
                    {t('app.quote.locked.paid')}
                  </span>
                ) : (
                  changed && (
                    <s className="text-[13px] text-text-2">
                      <span className="sr-only">
                        {t('app.quote.locked.wasSr')}
                      </span>
                      {money.money(step.amount)}
                    </s>
                  )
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

      {priceChanged && (
        <fieldset disabled={disabled} className="space-y-2">
          <legend id={groupId} className="mb-2 text-[14px] font-semibold">
            {t(
              quote > total
                ? 'app.quote.locked.higher'
                : 'app.quote.locked.lower',
              { amount: money.money(Math.abs(quote - total)) },
            )}
          </legend>
          {CHOICES.map((choice) => {
            const checked = dueSteps === choice;
            const result =
              choice === 'SPREAD'
                ? stepsAfterPrice(steps, quote, 'SPREAD')
                : null;
            const hint =
              choice === 'SPREAD'
                ? result && result.extra > 0
                  ? t('app.quote.locked.spreadNew', {
                      amount: money.money(result.extra),
                    })
                  : t('app.quote.locked.spreadHint', {
                      total: money.money(quote),
                    })
                : t('app.quote.locked.keepHint', {
                    total: money.money(total),
                  });
            return (
              <label
                key={choice}
                className={cn(
                  'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                  checked
                    ? 'border-primary bg-tint-coral/40'
                    : 'border-edge hover:bg-sunken',
                )}
              >
                <input
                  type="radio"
                  name={groupId}
                  value={choice}
                  checked={checked}
                  onChange={() => onDueSteps(choice)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium">
                    {t(
                      choice === 'SPREAD'
                        ? 'app.quote.locked.spread'
                        : 'app.quote.locked.keep',
                    )}
                  </span>
                  <span className="nums block text-[13px] text-text-2">
                    {hint}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
