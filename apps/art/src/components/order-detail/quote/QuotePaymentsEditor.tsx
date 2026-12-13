'use client';

import { Plus, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn,
} from '@hatohui/ui';
import { OrderFormNumberBox } from '@/components/order-forms/OrderFormNumberBox';
import {
  FIELD_CLASS,
  MENU_ITEM_CLASS,
  POPOVER_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import { newPaymentId } from '@/lib/stage-plan';
import {
  DELIVERY_KEY,
  QUOTE_FORM_LIMITS,
  paymentAmounts,
  type QuoteFormPayment,
  type QuoteFormStage,
} from '@/lib/quote-review';
import { usePaymentNames } from './usePaymentNames';

/** Payment steps: what they're called, how much, and which stage they come before. */
export function QuotePaymentsEditor({
  payments,
  stages,
  quote,
  money,
  showProblems,
  disabled,
  onChange,
}: {
  payments: QuoteFormPayment[];
  stages: QuoteFormStage[];
  quote: number;
  money: OrderFormMoney;
  showProblems: boolean;
  disabled: boolean;
  onChange: (payments: QuoteFormPayment[]) => void;
}) {
  const { t } = useTranslation('art');
  const names = usePaymentNames();
  const amounts = paymentAmounts(payments, quote);
  const percentTotal = payments
    .filter((payment) => payment.mode === 'PERCENT')
    .reduce((sum, payment) => sum + (payment.value ?? 0), 0);

  const update = (id: string, patch: Partial<QuoteFormPayment>) =>
    onChange(
      payments.map((payment) =>
        payment.id === id ? { ...payment, ...patch } : payment,
      ),
    );

  const add = () =>
    onChange([
      ...payments,
      {
        id: newPaymentId(),
        label: '',
        stageKey: DELIVERY_KEY,
        mode: 'PERCENT',
        value: Math.max(100 - percentTotal, 0) || null,
      },
    ]);

  const stageOptions = [
    ...stages.map((stage, index) => ({
      key: stage.key,
      label: t('app.quote.before', {
        stage:
          stage.label.trim() || t('app.quote.stageUntitled', { n: index + 1 }),
      }),
    })),
    { key: DELIVERY_KEY, label: t('app.quote.beforeDelivery') },
  ];

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {payments.map((payment, index) => {
          const name = names.of(payment, index, payments.length);
          const missing = showProblems && !payment.value;
          return (
            <li
              key={payment.id}
              className="flex flex-wrap items-center gap-2 rounded-xl border border-edge p-3 sm:flex-nowrap sm:border-0 sm:p-0"
            >
              <Input
                value={payment.label}
                placeholder={names.of(
                  { ...payment, label: '' },
                  index,
                  payments.length,
                )}
                maxLength={QUOTE_FORM_LIMITS.label}
                disabled={disabled}
                aria-label={t('app.quote.paymentName', { n: index + 1 })}
                onChange={(event) =>
                  update(payment.id, { label: event.target.value })
                }
                className={cn(FIELD_CLASS, 'min-w-0 flex-1')}
              />
              <OrderFormNumberBox
                value={payment.value}
                parse={
                  payment.mode === 'PERCENT'
                    ? (text) => {
                        const value = Number.parseInt(
                          text.replace(/\D/g, ''),
                          10,
                        );
                        return Number.isFinite(value)
                          ? Math.min(value, 100)
                          : null;
                      }
                    : money.parse
                }
                format={
                  payment.mode === 'PERCENT'
                    ? (value) => (value == null ? '' : String(value))
                    : money.toInput
                }
                prefix={payment.mode === 'PERCENT' ? undefined : money.symbol}
                suffix={payment.mode === 'PERCENT' ? '%' : undefined}
                label={t('app.quote.paymentValue', { label: name })}
                invalid={missing}
                disabled={disabled}
                className="w-24 shrink-0"
                onChange={(value) => update(payment.id, { value })}
              />
              <span className="nums w-16 shrink-0 text-right text-[15px] font-semibold">
                {money.money(amounts[index] ?? 0)}
              </span>
              <Select
                value={payment.stageKey}
                disabled={disabled}
                onValueChange={(stageKey) => update(payment.id, { stageKey })}
              >
                <SelectTrigger
                  aria-label={t('app.quote.dueFor', { label: name })}
                  className={cn(
                    FIELD_CLASS,
                    'w-full min-w-0 flex-1 sm:w-52 sm:flex-none',
                  )}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={POPOVER_CLASS}>
                  {stageOptions.map((option) => (
                    <SelectItem
                      key={option.key}
                      value={option.key}
                      className={MENU_ITEM_CLASS}
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <button
                type="button"
                onClick={() =>
                  onChange(payments.filter((item) => item.id !== payment.id))
                }
                disabled={disabled}
                aria-label={t('app.quote.removePayment', { label: name })}
                className="flex size-11 shrink-0 items-center justify-center rounded-lg text-text-2 hover:bg-sunken hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          );
        })}
      </ul>
      {showProblems && payments.some((payment) => !payment.value) && (
        <p className="text-[13px] text-destructive">
          {t('app.quote.paymentMissing')}
        </p>
      )}
      {percentTotal > 100 && (
        <p className="text-[13px] text-destructive">
          {t('app.quote.percentOver')}
        </p>
      )}
      {payments.length < QUOTE_FORM_LIMITS.payments && (
        <button
          type="button"
          onClick={add}
          disabled={disabled}
          className={cn(
            QUIET_BUTTON_CLASS,
            '-ml-3 inline-flex items-center gap-1.5 disabled:opacity-50',
          )}
        >
          <Plus aria-hidden className="size-4" />
          {t('app.quote.addPayment')}
        </button>
      )}
    </div>
  );
}
