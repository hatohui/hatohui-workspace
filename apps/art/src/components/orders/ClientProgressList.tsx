'use client';

import { Check } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionPublicDetailDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { inSentence, type ProgressEntry } from '@/lib/client-order';

/** The order from request to delivery, as a vertical list. */
export function ClientProgressList({
  commission,
  entries,
  waitingForOk,
}: {
  commission: CommissionPublicDetailDto;
  entries: ProgressEntry[];
  waitingForOk: boolean;
}) {
  const labels = useProgressLabels(commission, waitingForOk);

  return (
    <ol className="space-y-0">
      {entries.map((entry, index) => {
        const label = labels(entry);
        const isLast = index === entries.length - 1;
        return (
          <li
            key={entry.id}
            aria-current={entry.state === 'current' ? 'step' : undefined}
            className="relative flex gap-3 pb-4 last:pb-0"
          >
            {!isLast && (
              <span
                aria-hidden
                className="absolute top-7 bottom-1 left-[11px] w-px bg-edge"
              />
            )}
            <span
              aria-hidden
              className={cn(
                'relative flex size-6 shrink-0 items-center justify-center rounded-full',
                entry.state === 'done' &&
                  'bg-tint-coral text-tint-coral-foreground',
                entry.state === 'current' && 'border-2 border-primary',
                entry.state === 'next' && 'border-2 border-meter-off',
              )}
            >
              {entry.state === 'done' && <Check className="size-3.5" />}
              {entry.state === 'current' && (
                <span className="size-2.5 rounded-full bg-primary" />
              )}
            </span>
            <div className="min-w-0 pt-0.5">
              <p
                className={cn(
                  'nums text-[15px] leading-tight',
                  entry.state === 'current' && 'font-semibold',
                )}
              >
                <span className="sr-only">{label.state}: </span>
                {label.title}
              </p>
              {label.detail && (
                <p
                  className={cn(
                    'nums mt-1 text-[13px]',
                    label.isAlert ? 'text-accent-foreground' : 'text-text-2',
                  )}
                >
                  {label.detail}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export interface ProgressLabel {
  title: string;
  detail: string | null;
  isAlert: boolean;
  state: string;
}

export function useProgressLabels(
  commission: CommissionPublicDetailDto,
  waitingForOk: boolean,
) {
  const { t, i18n } = useTranslation('art');
  const format = useCommissionFormatters();
  const currency = commission.plan?.currency ?? commission.currency;
  const money = (amount: number) => format.money(amount, currency);

  return (entry: ProgressEntry): ProgressLabel => {
    const state = t(`orders.page.progress.state.${entry.state}`);
    switch (entry.kind) {
      case 'request':
        return {
          title: t('orders.page.progress.request'),
          detail: format.shortDate(entry.at),
          isAlert: false,
          state,
        };
      case 'quote':
        return {
          title:
            commission.quote !== null
              ? t('orders.page.progress.quoteAmount', {
                  amount: money(commission.plan?.total || commission.quote),
                })
              : t('orders.page.progress.quote'),
          detail: entry.at
            ? format.shortDate(entry.at)
            : t('orders.page.progress.quoteComing'),
          isAlert: false,
          state,
        };
      case 'delivery':
        return {
          title: t('orders.page.quote.delivery'),
          detail: entry.at ? format.shortDate(entry.at) : null,
          isAlert: false,
          state,
        };
      case 'stage':
        return {
          title: entry.stage.label,
          detail:
            entry.state === 'current'
              ? waitingForOk
                ? t('orders.page.progress.waitingForOk')
                : t('orders.page.progress.working')
              : null,
          isAlert: entry.state === 'current' && waitingForOk,
          state,
        };
      case 'payment': {
        const { payment } = entry;
        const detail = payment.paidAt
          ? t('orders.page.progress.paidOn', {
              date: format.shortDate(payment.paidAt),
            })
          : payment.isDue
            ? t('orders.page.progress.dueNow')
            : entry.beforeStage
              ? t('orders.page.progress.before', {
                  stage: inSentence(entry.beforeStage, i18n.language),
                })
              : null;
        return {
          title: t(`orders.page.progress.payment.${entry.role}`, {
            amount: money(payment.amount),
          }),
          detail,
          isAlert: !payment.paidAt && payment.isDue,
          state,
        };
      }
    }
  };
}
