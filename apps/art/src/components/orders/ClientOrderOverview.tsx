'use client';

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionPublicDetailDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import { TermsAgreedRow } from '@/components/terms/TermsAgreedSheet';
import { CARD_CLASS } from '@/constants/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import type { ProgressEntry } from '@/lib/client-order';
import { ClientProgressList, useProgressLabels } from './ClientProgressList';

interface OverviewProps {
  commission: CommissionPublicDetailDto;
  entries: ProgressEntry[];
  waitingForOk: boolean;
}

/** Desktop side column: the whole order, then what it costs. */
export function ClientOrderAside({
  footer,
  ...props
}: OverviewProps & { footer?: ReactNode }) {
  const { t } = useTranslation('art');

  return (
    <aside className="hidden space-y-4 lg:block">
      <section
        aria-labelledby="client-progress-title"
        className={cn(CARD_CLASS, 'px-6 py-6')}
      >
        <h2
          id="client-progress-title"
          className="mb-5 text-[17px] font-semibold"
        >
          {t('orders.page.progress.title')}
        </h2>
        <ClientProgressList {...props} />
      </section>
      <ClientPriceFacts commission={props.commission} layout="rows" />
      {footer}
    </aside>
  );
}

/** Phone: where the order stands in one card, with the full list folded. */
export function ClientOrderSummary(props: OverviewProps) {
  const { t } = useTranslation('art');
  const id = useId();
  const [open, setOpen] = useState(false);
  const labels = useProgressLabels(props.commission, props.waitingForOk);
  const { entries } = props;
  const found = entries.findIndex((entry) => entry.state === 'current');
  // With nothing under way, stand on the last step reached.
  const currentIndex =
    found >= 0
      ? found
      : Math.max(
          0,
          entries.findLastIndex((entry) => entry.state === 'done'),
        );
  const current = entries[currentIndex];
  const label = current ? labels(current) : null;
  const filled = entries.filter((entry) => entry.state !== 'next').length;

  return (
    <section className={cn(CARD_CLASS, 'px-5 py-4 lg:hidden')}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold">
            {label?.title}
          </span>
          <span className="nums block text-[13px] text-text-2">
            {[
              t('orders.page.progress.step', {
                step: currentIndex + 1,
                count: entries.length,
              }),
              label?.detail,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            'size-5 shrink-0 text-text-2 transition-transform motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
        <span className="sr-only">{t('orders.page.progress.showAll')}</span>
      </button>
      <div aria-hidden className="mt-3 flex gap-1">
        {entries.map((entry, index) => (
          <span
            key={entry.id}
            className={cn(
              'h-1 flex-1 rounded-full',
              index < filled ? 'bg-primary' : 'bg-meter-off',
            )}
          />
        ))}
      </div>
      <div id={id} hidden={!open} className="mt-5">
        <ClientProgressList {...props} />
      </div>
      <div className="mt-4 border-t border-edge pt-4">
        <ClientPriceFacts commission={props.commission} layout="columns" />
      </div>
    </section>
  );
}

function ClientPriceFacts({
  commission,
  layout,
}: {
  commission: CommissionPublicDetailDto;
  layout: 'rows' | 'columns';
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const plan = commission.plan;
  const currency = plan?.currency ?? commission.currency;
  const total = plan && plan.total > 0 ? plan.total : commission.quote;
  const hasSteps = Boolean(plan && plan.payments.length > 0);
  const paid = plan?.paid ?? 0;
  const percent =
    total && total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const neededBy = commission.deadline
    ? format.shortDate(commission.deadline)
    : t('orders.page.price.noRush');

  if (layout === 'columns') {
    return (
      <dl className="grid grid-cols-3 gap-3">
        <Fact label={t('orders.facts.price')}>
          {total !== null
            ? format.money(total, currency)
            : t('orders.page.price.soon')}
        </Fact>
        {hasSteps && (
          <Fact label={t('orders.page.price.paid')}>
            {format.money(paid, currency)}
          </Fact>
        )}
        <Fact label={t('orders.page.price.neededBy')}>{neededBy}</Fact>
        {commission.terms && (
          <div className="col-span-3 border-t border-edge pt-1">
            <TermsAgreedRow
              terms={commission.terms}
              viewer={{ kind: 'client' }}
            />
          </div>
        )}
      </dl>
    );
  }

  return (
    <section
      aria-label={t('orders.facts.price')}
      className={cn(CARD_CLASS, 'px-6 py-5')}
    >
      <dl className="space-y-3 text-[15px]">
        <Row label={t('orders.facts.price')}>
          {total !== null
            ? format.money(total, currency)
            : t('orders.page.price.soon')}
        </Row>
        {hasSteps && total !== null && (
          <div className="space-y-2">
            <Row label={t('orders.page.price.paid')}>
              {t('orders.page.price.paidOf', {
                paid: format.money(paid, currency),
                total: format.money(total, currency),
              })}
            </Row>
            <div
              role="meter"
              aria-label={t('orders.page.price.paid')}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-1 overflow-hidden rounded-full bg-meter-off"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        )}
        <Row label={t('orders.page.price.neededBy')}>{neededBy}</Row>
      </dl>
      {commission.terms && (
        <div className="mt-3 border-t border-edge pt-1.5">
          <TermsAgreedRow
            terms={commission.terms}
            viewer={{ kind: 'client' }}
          />
        </div>
      )}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-text-2">{label}</dt>
      <dd className="nums truncate text-[15px] font-semibold">{children}</dd>
    </div>
  );
}

function Row({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-text-2">{label}</dt>
      <dd className="nums text-right font-semibold">{children}</dd>
    </div>
  );
}
