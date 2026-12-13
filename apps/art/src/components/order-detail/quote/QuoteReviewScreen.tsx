'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionDetailDto, QuoteReviewDto } from '@hatohui/models';
import { Button, Skeleton, cn } from '@hatohui/ui';
import { StateCard } from '@/components/shared/StateCard';
import { CARD_CLASS, OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { useOrderFormMoney } from '@/hooks/useOrderFormMoney';
import { useQuoteReviewAdmin } from '@/hooks/useQuoteReviewAdmin';
import { OrderRequestCard } from '../OrderRequestCard';
import { QuoteCard } from './QuoteCard';

function statusKey(review: QuoteReviewDto | undefined) {
  if (!review) return null;
  if (review.agreedAt) return 'agreed';
  if (review.sentAt) return 'waiting';
  if (review.state === 'READY') return 'ready';
  if (review.state === 'DRAFTING') return 'drafting';
  return 'needsQuote';
}

/** An accepted order before work starts: the quote and the request side by side. */
export function QuoteReviewScreen({
  commission,
  menu,
  onOpenOrder,
}: {
  commission: CommissionDetailDto;
  menu: ReactNode;
  onOpenOrder: () => void;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const money = useOrderFormMoney(commission.currency);
  const admin = useQuoteReviewAdmin(commission.id);
  const review = admin.review;
  const status = statusKey(review);
  const type = format.type(
    commission.commissionTypeKey,
    commission.commissionTypeLabel,
  );

  return (
    <div className="space-y-6 pb-10">
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 space-y-1">
          <Link
            href="/app/requests"
            className="inline-flex min-h-11 items-center gap-1.5 text-[14px] text-text-2 underline-offset-4 hover:text-foreground hover:underline focus-visible:underline focus-visible:outline-none"
          >
            <ArrowLeft aria-hidden className="size-4" />
            {t('app.quote.back')}
          </Link>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="font-serif text-[32px] leading-tight break-words sm:text-[40px]">
              {commission.clientName}
            </h1>
            {status && (
              <span
                className={cn(
                  'rounded-full px-2.5 py-1 text-[13px] font-semibold',
                  status === 'waiting' || status === 'drafting'
                    ? 'bg-sunken text-text-2'
                    : 'bg-tint-coral text-tint-coral-foreground',
                )}
              >
                {t(`app.quote.status.${status}`, {
                  name: commission.clientName,
                })}
              </span>
            )}
          </div>
          <p className="nums text-[15px] text-text-2">
            {t('app.quote.subline', {
              type,
              when: format.dateTime(commission.statusChangedAt),
            })}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">{menu}</div>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-6">
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          <OrderRequestCard commission={commission} />
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          {admin.isLoading ? (
            <div aria-busy className={cn(CARD_CLASS, 'space-y-4 p-5 sm:p-7')}>
              <Skeleton className="h-6 w-56 rounded-md" />
              <Skeleton className="h-12 w-44 rounded-lg" />
              <Skeleton className="h-20 rounded-lg" />
              <Skeleton className="h-11 rounded-lg" />
              <Skeleton className="h-11 rounded-lg" />
            </div>
          ) : !review ? (
            <StateCard
              title={t('app.quote.loadError')}
              body={t('app.quote.loadErrorBody')}
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void admin.retry()}
                  className={OUTLINE_BUTTON_CLASS}
                >
                  {t('app.quote.tryAgain')}
                </Button>
              }
            />
          ) : (
            <QuoteCard
              review={review}
              admin={admin}
              clientName={commission.clientName}
              money={money}
              onOpenOrder={onOpenOrder}
            />
          )}
        </div>
      </div>
    </div>
  );
}
