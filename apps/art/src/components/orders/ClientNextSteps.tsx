'use client';

import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import { inSentence } from '@/lib/client-order';

/** Before work starts: how the quote turns into a booked spot. */
export function ClientNextSteps({
  canAgree,
  hasDeposit,
  firstStage,
}: {
  /** The quote can be agreed to here, on the order page. */
  canAgree: boolean;
  hasDeposit: boolean;
  firstStage: string | null;
}) {
  const { t, i18n } = useTranslation('art');
  const start = firstStage
    ? t('orders.page.next.start', {
        stage: inSentence(firstStage, i18n.language),
      })
    : t('orders.page.next.startWork');
  const agree = [t('orders.page.next.agree'), t('orders.page.next.agreeBody')];
  const steps = canAgree
    ? hasDeposit
      ? [
          agree,
          [t('orders.page.next.deposit'), t('orders.page.next.depositBody')],
          [start, t('orders.page.next.startBody')],
        ]
      : [agree, [start, t('orders.page.next.startBody')]]
    : hasDeposit
      ? [
          [t('orders.page.next.deposit'), t('orders.page.next.depositBody')],
          [t('orders.page.next.markPaid'), t('orders.page.next.markPaidBody')],
          [start, t('orders.page.next.startBody')],
        ]
      : [
          [t('orders.page.next.reply'), t('orders.page.next.replyBody')],
          [start, t('orders.page.next.startBody')],
        ];

  return (
    <section
      aria-labelledby="client-next-title"
      className={cn(CARD_CLASS, 'px-5 py-5 sm:px-6')}
    >
      <h2 id="client-next-title" className="text-[17px] font-semibold">
        {t('orders.page.next.title')}
      </h2>
      <ol className="mt-4 space-y-4">
        {steps.map(([title, body], index) => (
          <li key={title} className="flex gap-3">
            <span
              aria-hidden
              className={cn(
                'nums flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold',
                index === 0
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-sunken text-text-2',
              )}
            >
              {index + 1}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-[15px] font-medium">{title}</p>
              <p className="text-[14px] text-text-2">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
