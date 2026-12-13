'use client';

import { useId, type ReactNode } from 'react';
import { useTranslation } from '@hatohui/i18n';
import { PaymentAmountMode } from '@hatohui/models';
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn,
} from '@hatohui/ui';
import {
  FIELD_SCOPE_CLASS,
  MENU_ITEM_CLASS,
  POPOVER_CLASS,
  PRIMARY_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  DELIVERY_KEY,
  STAGE_PLAN_LIMITS,
  type EditorPayment,
  type StagePlanDoc,
} from '@/lib/stage-plan';
import { OrderFormNumberBox } from '../OrderFormNumberBox';
import { OrderFormSegmented } from '../OrderFormSegmented';
import { usePaymentText } from './usePaymentText';

const parsePercent = (text: string): number | null => {
  const value = Number(text.replace(/[^\d]/g, ''));
  if (!text.trim() || !Number.isFinite(value) || value <= 0) return null;
  return Math.min(Math.round(value), STAGE_PLAN_LIMITS.percent);
};

/** Switching between % and a sum keeps the number the artist typed. */
const convert = (step: EditorPayment, mode: PaymentAmountMode) => {
  if (mode === step.mode) return step.amount;
  return mode === PaymentAmountMode.FIXED
    ? step.amount * 100
    : Math.min(
        Math.max(Math.round(step.amount / 100), 1),
        STAGE_PLAN_LIMITS.percent,
      );
};

/** A small popover for one payment step: how much, and at which stage. */
export function PaymentStepPopover({
  open,
  onOpenChange,
  step,
  doc,
  money,
  onChange,
  onRemove,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  step: EditorPayment;
  doc: StagePlanDoc;
  money: OrderFormMoney;
  onChange: (patch: Partial<EditorPayment>, target: string) => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation('art');
  const text = usePaymentText(money);
  const amountId = useId();
  const dueId = useId();
  const isPercent = step.mode === PaymentAmountMode.PERCENT;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="end"
        className={cn(POPOVER_CLASS, FIELD_SCOPE_CLASS, 'w-72 space-y-4 p-4')}
      >
        <h3 className="text-[15px] font-semibold">
          {t('app.orderForms.stages.payment.title')}
        </h3>
        <div className="space-y-1.5">
          <label htmlFor={amountId} className="text-[13px] text-text-2">
            {t('app.orderForms.stages.payment.amount')}
          </label>
          <div className="flex items-center gap-2">
            <OrderFormNumberBox
              id={amountId}
              value={step.amount || null}
              parse={isPercent ? parsePercent : money.parse}
              format={(value) =>
                value == null
                  ? ''
                  : isPercent
                    ? String(value)
                    : money.toInput(value)
              }
              onChange={(value) => onChange({ amount: value ?? 0 }, 'amount')}
              label={t('app.orderForms.stages.payment.amount')}
              prefix={isPercent ? undefined : money.symbol}
              suffix={isPercent ? '%' : undefined}
              invalid={!step.amount}
              className="w-28"
            />
            <OrderFormSegmented
              label={t('app.orderForms.stages.payment.modeLabel')}
              value={step.mode}
              options={[
                { value: PaymentAmountMode.PERCENT, label: '%' },
                { value: PaymentAmountMode.FIXED, label: money.symbol },
              ]}
              onChange={(mode) =>
                onChange({ mode, amount: convert(step, mode) }, 'mode')
              }
            />
          </div>
          {!step.amount && (
            <p className="text-[13px] text-destructive">
              {t('app.orderForms.stages.payment.amountMissing')}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <label htmlFor={dueId} className="text-[13px] text-text-2">
            {t('app.orderForms.stages.payment.dueAt')}
          </label>
          <Select
            value={step.stageKey}
            onValueChange={(stageKey) => onChange({ stageKey }, 'stage')}
          >
            <SelectTrigger id={dueId}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={POPOVER_CLASS}>
              {[...doc.stages.map((stage) => stage.key), DELIVERY_KEY].map(
                (key) => (
                  <SelectItem key={key} value={key} className={MENU_ITEM_CLASS}>
                    {text.stageName(doc, key)}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onRemove}
            className={cn(
              QUIET_BUTTON_CLASS,
              '-ml-3 text-destructive hover:bg-destructive/10 hover:text-destructive',
            )}
          >
            {t('app.orderForms.stages.payment.remove')}
          </Button>
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className={PRIMARY_BUTTON_CLASS}
          >
            {t('app.orderForms.stages.payment.done')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
