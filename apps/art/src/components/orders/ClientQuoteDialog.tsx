'use client';

import { useTranslation } from '@hatohui/i18n';
import type { CommissionPublicDetailDto } from '@hatohui/models';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  cn,
} from '@hatohui/ui';
import { QUEUE_UNLOCK_SHEET_CLASS } from '@/constants/queue';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { inSentence } from '@/lib/client-order';

/** The quote as it stands: price, each payment step and when it is due. */
export function ClientQuoteDialog({
  commission,
  open,
  onOpenChange,
}: {
  commission: CommissionPublicDetailDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, i18n } = useTranslation('art');
  const format = useCommissionFormatters();
  const plan = commission.plan;
  const currency = plan?.currency ?? commission.currency;
  const total = plan && plan.total > 0 ? plan.total : commission.quote;
  const payments = plan?.payments ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(QUEUE_UNLOCK_SHEET_CLASS, 'bg-surface p-6 sm:p-8')}
      >
        <DialogHeader className="text-left">
          <DialogTitle className="font-serif text-[28px] leading-tight font-semibold">
            {t('orders.page.quote.title')}
          </DialogTitle>
          <DialogDescription className="text-[15px] text-text-2">
            {commission.quoteSentAt
              ? t('orders.page.quote.sentTo', {
                  email: commission.clientEmail,
                  date: format.shortDate(commission.quoteSentAt),
                })
              : t('orders.page.quote.inbox', { email: commission.clientEmail })}
          </DialogDescription>
        </DialogHeader>
        <dl className="space-y-3 text-[15px]">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-text-2">{t('orders.facts.price')}</dt>
            <dd className="nums text-xl font-semibold">
              {total !== null ? format.money(total, currency) : '—'}
            </dd>
          </div>
        </dl>
        {payments.length > 0 && (
          <ul className="divide-y divide-edge border-y border-edge">
            {payments.map((payment) => {
              const amount =
                payment.mode === 'PERCENT'
                  ? `${payment.value}%`
                  : format.money(payment.amount, currency);
              const when = payment.paidAt
                ? t('orders.page.progress.paidOn', {
                    date: format.shortDate(payment.paidAt),
                  })
                : payment.isDue
                  ? t('orders.page.progress.dueNow')
                  : t('orders.page.progress.before', {
                      stage: inSentence(
                        payment.stageLabel ?? t('orders.page.quote.delivery'),
                        i18n.language,
                      ),
                    });
              return (
                <li
                  key={payment.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="nums text-[15px] font-medium">
                      {t('orders.page.quote.step', {
                        amount,
                        stage:
                          payment.stageLabel ?? t('orders.page.quote.delivery'),
                      })}
                    </p>
                    <p
                      className={cn(
                        'nums text-[13px]',
                        !payment.paidAt && payment.isDue
                          ? 'text-accent-foreground'
                          : 'text-text-2',
                      )}
                    >
                      {when}
                    </p>
                  </div>
                  <p className="nums shrink-0 text-[15px] font-semibold">
                    {format.money(payment.amount, currency)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-[14px] text-text-2">
          {t('orders.page.quote.howToPay')}
        </p>
      </DialogContent>
    </Dialog>
  );
}
