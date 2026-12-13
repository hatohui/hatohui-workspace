'use client';

import { useId, useState } from 'react';
import { ChevronDown, TriangleAlert } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import type { FormPrice } from '@/lib/order-form-builder';
import { OrderFormNumberBox } from './OrderFormNumberBox';

/** What clients pay, how it adds up, and the price every order starts from. */
export function OrderFormPricePanel({
  price,
  basePrice,
  missingPrices,
  money,
  onBasePrice,
}: {
  price: FormPrice;
  basePrice: number;
  missingPrices: number;
  money: OrderFormMoney;
  onBasePrice: (cents: number) => void;
}) {
  const { t } = useTranslation('art');
  const [open, setOpen] = useState(false);
  const breakdownId = useId();
  const baseId = useId();
  const total = money.total(price.low, price.high);
  const maxPercent = price.lines.reduce(
    (sum, line) => sum + line.span.percent,
    0,
  );

  return (
    <section className={cn(CARD_CLASS, 'space-y-4 p-5')}>
      <div>
        <h2 className="text-[13px] font-medium text-text-2">
          {t('app.orderForms.panel.clientsPay')}
        </h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={breakdownId}
          onClick={() => setOpen(!open)}
          className="-mx-1 flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-1 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span className="nums text-[26px] leading-tight font-semibold">
            {total}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              'size-5 shrink-0 transition-transform',
              open && 'rotate-180',
            )}
          />
          <span className="sr-only">
            {t('app.orderForms.panel.showAddsUp', { range: total })}
          </span>
        </button>
        {missingPrices > 0 && (
          <p className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-destructive/10 px-2 py-1 text-[13px] font-medium text-destructive">
            <TriangleAlert aria-hidden className="size-3.5" />
            {t('app.orderForms.panel.missing', { count: missingPrices })}
          </p>
        )}
      </div>

      {open && (
        <div id={breakdownId} className="space-y-2 border-t border-border pt-4">
          <h3 className="text-[15px] font-semibold">
            {t('app.orderForms.panel.addsUp', { range: total })}
          </h3>
          <dl className="nums space-y-1.5 text-[15px]">
            <div className="flex justify-between gap-3">
              <dt>{t('app.orderForms.panel.startingPrice')}</dt>
              <dd>{money.money(basePrice)}</dd>
            </div>
            {price.lines.map((line) => (
              <div key={line.fieldKey} className="flex justify-between gap-3">
                <dt className="min-w-0 truncate">
                  {line.label.trim() || t('app.orderForms.untitled')}
                </dt>
                <dd className="shrink-0 text-text-2">
                  {money.span(line.span)}
                </dd>
              </div>
            ))}
            <div className="flex justify-between gap-3 border-t border-border pt-2 font-semibold">
              <dt>{t('app.orderForms.panel.lowest')}</dt>
              <dd>{money.money(price.low)}</dd>
            </div>
            <div className="flex justify-between gap-3 font-semibold">
              <dt>{t('app.orderForms.panel.highest')}</dt>
              <dd>
                {price.high == null
                  ? t('app.orderForms.panel.noTop')
                  : money.money(price.high)}
              </dd>
            </div>
          </dl>
          {maxPercent > 0 && price.high != null && (
            <p className="text-[13px] text-text-2">
              {t('app.orderForms.panel.percent', { percent: maxPercent })}
            </p>
          )}
        </div>
      )}

      <div className="space-y-1.5 border-t border-border pt-4">
        <label
          htmlFor={baseId}
          className="block text-[13px] font-medium text-text-2"
        >
          {t('app.orderForms.panel.startingPrice')}
        </label>
        <OrderFormNumberBox
          id={baseId}
          value={basePrice || null}
          placeholder="0"
          parse={money.parse}
          format={money.toInput}
          prefix={money.symbol}
          label={t('app.orderForms.panel.startingPrice')}
          onChange={(cents) => onBasePrice(cents ?? 0)}
        />
      </div>
    </section>
  );
}
