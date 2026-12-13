'use client';

import { useTranslation } from '@hatohui/i18n';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  cn,
} from '@hatohui/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  BUILDER_LIMITS,
  type BuilderChoice,
  type PriceMode,
} from '@/lib/order-form-builder';
import { OrderFormNumberBox } from './OrderFormNumberBox';
import { OrderFormProblem } from './OrderFormProblem';

const MODES: readonly PriceMode[] = [
  'FIXED',
  'STARTING_FROM',
  'RANGE',
  'PERCENTAGE',
];

const parsePercent = (text: string) => {
  const digits = text.replace(/[^\d]/g, '');
  return digits ? Number(digits) : null;
};
const formatPercent = (value: number | null | undefined) =>
  value == null ? '' : String(value);

/** One price box: how much, and whether it adds, starts from, spans or is a percent. */
export function OrderFormPriceInput({
  id,
  choice,
  name,
  money,
  problem,
  onChange,
}: {
  id: string;
  choice: BuilderChoice;
  /** The choice's name, for screen readers. */
  name: string;
  money: OrderFormMoney;
  problem: 'amount' | 'maxAmount' | null;
  onChange: (patch: Partial<BuilderChoice>) => void;
}) {
  const { t } = useTranslation('art');
  const isPercent = choice.priceMode === 'PERCENTAGE';
  const errorId = `${id}-error`;
  const amountProps = isPercent
    ? { parse: parsePercent, format: formatPercent, prefix: '+', suffix: '%' }
    : {
        parse: money.parse,
        format: money.toInput,
        prefix: `+${money.symbol}`,
        suffix: choice.priceMode === 'STARTING_FROM' ? '+' : undefined,
      };
  const message =
    problem === 'amount'
      ? isPercent && choice.amount != null
        ? t('app.orderForms.price.percentTooHigh')
        : t('app.orderForms.price.missing')
      : problem === 'maxAmount'
        ? t('app.orderForms.price.topMissing')
        : null;

  const changeMode = (mode: PriceMode) => {
    const fromPercent = isPercent !== (mode === 'PERCENTAGE');
    onChange({
      priceMode: mode,
      amount: fromPercent ? null : choice.amount,
      maxAmount: mode === 'RANGE' ? choice.maxAmount : null,
    });
  };

  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex gap-1.5">
        <OrderFormNumberBox
          id={id}
          value={choice.amount}
          {...amountProps}
          label={t('app.orderForms.price.amountFor', { label: name })}
          invalid={problem === 'amount'}
          describedBy={problem === 'amount' ? errorId : undefined}
          className="flex-1"
          onChange={(amount) =>
            onChange({
              amount:
                isPercent && amount != null
                  ? Math.min(amount, BUILDER_LIMITS.percent + 1)
                  : amount,
            })
          }
        />
        <Select
          value={choice.priceMode}
          onValueChange={(mode) => changeMode(mode as PriceMode)}
        >
          <SelectTrigger
            aria-label={t('app.orderForms.price.modeFor', { label: name })}
            className={cn(
              'size-11 shrink-0 justify-center rounded-lg border-control bg-field p-0 shadow-none dark:bg-field',
              '[&>span:first-child]:sr-only',
            )}
          >
            <span>{t(`app.orderForms.price.modes.${choice.priceMode}`)}</span>
          </SelectTrigger>
          <SelectContent align="end">
            {MODES.map((mode) => (
              <SelectItem key={mode} value={mode} className="min-h-10">
                {t(`app.orderForms.price.modes.${mode}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {choice.priceMode === 'RANGE' && (
        <OrderFormNumberBox
          value={choice.maxAmount}
          parse={money.parse}
          format={money.toInput}
          prefix={`${t('app.orderForms.price.and')} ${money.symbol}`}
          label={t('app.orderForms.price.topFor', { label: name })}
          invalid={problem === 'maxAmount'}
          describedBy={problem === 'maxAmount' ? errorId : undefined}
          onChange={(maxAmount) => onChange({ maxAmount })}
        />
      )}
      {message && <OrderFormProblem id={errorId}>{message}</OrderFormProblem>}
    </div>
  );
}
