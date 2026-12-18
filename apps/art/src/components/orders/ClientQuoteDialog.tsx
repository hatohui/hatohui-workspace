'use client';

import { useState } from 'react';
import { Check, CircleAlert } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionPublicDetailDto } from '@hatohui/models';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  Button,
  DialogTitle,
  Spinner,
  cn,
} from '@hatohui/ui';
import { QUEUE_UNLOCK_SHEET_CLASS } from '@/constants/queue';
import { PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { canAgreeToQuote, inSentence } from '@/lib/client-order';

/**
 * The quote as it stands: price, each payment step and when it is due, and
 * the client's yes.
 */
export function ClientQuoteDialog({
  commission,
  open,
  isAgreeing,
  onOpenChange,
  onAgree,
}: {
  commission: CommissionPublicDetailDto;
  open: boolean;
  isAgreeing: boolean;
  onOpenChange: (open: boolean) => void;
  onAgree: () => Promise<unknown>;
}) {
  const { t, i18n } = useTranslation('art');
  const [agreeFailed, setAgreeFailed] = useState(false);
  const format = useCommissionFormatters();
  const plan = commission.plan;
  const currency = plan?.currency ?? commission.currency;
  const total = plan && plan.total > 0 ? plan.total : commission.quote;
  const payments = plan?.payments ?? [];
  const canAgree = canAgreeToQuote(commission);
  const firstDue = payments[0] && !payments[0].paidAt ? payments[0] : null;

  const agree = async () => {
    setAgreeFailed(false);
    try {
      await onAgree();
    } catch {
      setAgreeFailed(true);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setAgreeFailed(false);
        onOpenChange(next);
      }}
    >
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
        {commission.quoteAgreedAt && (
          <p className="nums inline-flex items-center gap-1.5 self-start rounded-full bg-tint-coral px-3 py-1 text-[13px] font-semibold text-tint-coral-foreground">
            <Check aria-hidden className="size-3.5" />
            {t('orders.page.quote.agreedOn', {
              date: format.shortDate(commission.quoteAgreedAt),
            })}
          </p>
        )}
        {canAgree && (
          <div className="space-y-3 border-t border-edge pt-5">
            {firstDue && (
              <p className="nums text-[15px]">
                {t('orders.page.quote.dueOnAgree', {
                  amount: format.money(firstDue.amount, currency),
                })}
              </p>
            )}
            {agreeFailed && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-[14px] font-medium text-destructive"
              >
                <CircleAlert aria-hidden className="size-4 shrink-0" />
                {t('orders.page.quote.agreeFailed')}
              </p>
            )}
            <Button
              type="button"
              disabled={isAgreeing}
              onClick={() => void agree()}
              className={cn(PRIMARY_BUTTON_CLASS, 'w-full sm:w-auto')}
            >
              {isAgreeing ? <Spinner /> : <Check aria-hidden />}
              {isAgreeing
                ? t('orders.page.quote.agreeing')
                : t('orders.page.quote.agree')}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
