'use client';

import { useTranslation } from '@hatohui/i18n';
import type { OrderFormChoiceDto } from '@hatohui/models';
import { BUILDER_LIMITS, type PriceSpan } from '@/lib/order-form-builder';

/** Money in the builder: shown in the artist's currency, typed as plain numbers. */
export function useOrderFormMoney(currency: string) {
  const { t, i18n } = useTranslation('art');

  const money = (cents: number) => {
    const digits = cents % 100 === 0 ? 0 : 2;
    return new Intl.NumberFormat(i18n.language, {
      style: 'currency',
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(cents / 100);
  };

  const symbol =
    new Intl.NumberFormat(i18n.language, { style: 'currency', currency })
      .formatToParts(0)
      .find((part) => part.type === 'currency')?.value ?? currency;

  /** What goes in a price box for an amount. */
  const toInput = (cents: number | null | undefined) =>
    cents == null ? '' : String(cents / 100);

  /** Cents from what the artist typed, or null when it isn't a price. */
  const parse = (text: string): number | null => {
    const cleaned = text.replace(/[^\d.,]/g, '').replace(',', '.');
    if (!cleaned) return null;
    const value = Number(cleaned);
    if (!Number.isFinite(value) || value < 0) return null;
    return Math.min(Math.round(value * 100), BUILDER_LIMITS.amount);
  };

  /** A choice's price as the row summary shows it. */
  const choicePrice = (
    choice: Pick<OrderFormChoiceDto, 'priceMode' | 'amount' | 'maxAmount'>,
  ) => {
    if (choice.priceMode === 'PERCENTAGE')
      return t('app.orderForms.summary.percent', { percent: choice.amount });
    if (choice.priceMode === 'STARTING_FROM')
      return t('app.orderForms.summary.from', { price: money(choice.amount) });
    if (choice.priceMode === 'RANGE')
      return t('app.orderForms.summary.range', {
        low: money(choice.amount),
        high: money(choice.maxAmount ?? choice.amount),
      });
    return t('app.orderForms.summary.single', { price: money(choice.amount) });
  };

  /** What a question can add, as one short phrase. */
  const span = (value: PriceSpan) => {
    const parts: string[] = [];
    if (value.high == null) {
      parts.push(t('app.orderForms.summary.from', { price: money(value.low) }));
    } else if (value.high > 0 || value.percent === 0) {
      parts.push(
        value.low === value.high
          ? t('app.orderForms.summary.single', { price: money(value.low) })
          : t('app.orderForms.summary.range', {
              low: money(value.low),
              high: money(value.high),
            }),
      );
    }
    if (value.percent > 0)
      parts.push(
        t('app.orderForms.summary.percent', { percent: value.percent }),
      );
    return parts.join(' · ');
  };

  /** What clients pay in total. */
  const total = (low: number, high: number | null) =>
    high == null
      ? t('app.orderForms.panel.from', { low: money(low) })
      : low === high
        ? money(low)
        : t('app.orderForms.panel.range', {
            low: money(low),
            high: money(high),
          });

  return { money, symbol, toInput, parse, choicePrice, span, total };
}

export type OrderFormMoney = ReturnType<typeof useOrderFormMoney>;
