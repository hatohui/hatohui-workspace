'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@hatohui/i18n';
import {
  getCommissionQueryKey,
  getOrderPlanQueryKey,
  type CreateCommissionProgressDto,
} from '@hatohui/models';
import { Button } from '@hatohui/ui';
import { CommissionPurgeBanner } from '@/components/commission/CommissionPurgeBanner';
import { CommissionHistoryList } from '@/components/commission/CommissionHistoryList';
import { StateCard } from '@/components/shared/StateCard';
import { OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { useArtistAttachmentUpload } from '@/hooks/useAttachmentUpload';
import { useCommissionDetail } from '@/hooks/useCommissionDetail';
import { useCommissionProgressAdmin } from '@/hooks/useCommissionProgress';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { useOrderPlanAdmin } from '@/hooks/useOrderPlanAdmin';
import { useProgressPostForm } from '@/hooks/useProgressPostForm';
import {
  currentStageOf,
  isOrderClosed,
  isPlanEditable,
  orderHistory,
  orderNotes,
} from '@/lib/order-detail';
import { QUOTABLE_STATUSES } from '@/lib/quote-review';
import { ArtistOrderHeader } from './ArtistOrderHeader';
import { ArtistOrderMenu } from './ArtistOrderMenu';
import { ArtistOrderSkeleton } from './ArtistOrderSkeleton';
import { OrderHistoryCard } from './OrderHistoryCard';
import { OrderNowCard } from './OrderNowCard';
import { OrderPaymentsCard } from './OrderPaymentsCard';
import { OrderRequestCard } from './OrderRequestCard';
import { ArtistMoreRequests } from '@/components/shared/ArtistMoreRequests';
import { OrderStageStrip } from './OrderStageStrip';
import { ORDER_COMPOSER_TITLE_ID } from './OrderUpdateComposer';
import { OrderUpdatesSection } from './OrderUpdatesSection';
import { QuoteReviewScreen } from './quote/QuoteReviewScreen';

export function ArtistOrderPage({ id }: { id: string }) {
  const { t } = useTranslation('art');
  const queryClient = useQueryClient();
  const format = useCommissionFormatters();
  const detail = useCommissionDetail(id);
  const admin = useOrderPlanAdmin(id);
  const progress = useCommissionProgressAdmin(id);
  const upload = useArtistAttachmentUpload(id);
  const plan = admin.plan;
  const current = currentStageOf(plan);

  const createPost = async (
    data: Omit<CreateCommissionProgressDto, 'commissionId'>,
  ) => {
    await progress.create(data);
    if (data.isFinal) {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getCommissionQueryKey(id) }),
        queryClient.invalidateQueries({ queryKey: getOrderPlanQueryKey(id) }),
      ]);
    }
  };
  const form = useProgressPostForm(upload, createPost, current?.label);

  const commission = detail.commission;
  // Until the client agrees, the order is its quote. Once agreed it stays on
  // the quote long enough to show that, then opens the order.
  const wantsQuote =
    !!commission &&
    !commission.purgedAt &&
    QUOTABLE_STATUSES.has(commission.status) &&
    !commission.quoteAgreedAt;
  const [keptOnQuote, setKeptOnQuote] = useState(false);
  if (wantsQuote && !keptOnQuote) setKeptOnQuote(true);

  if (detail.isLoading) return <ArtistOrderSkeleton />;
  if (!commission) {
    return (
      <StateCard
        title={t('commission.artistOrder.notFound')}
        body={t('commission.artistOrder.notFoundBody')}
        action={
          <Button asChild variant="outline" className={OUTLINE_BUTTON_CLASS}>
            <Link href="/app/commissions">
              {t('commission.artistOrder.backToOrders')}
            </Link>
          </Button>
        }
      />
    );
  }

  const menu = <ArtistOrderMenu commission={commission} detail={detail} />;

  if (commission.purgedAt) {
    return (
      <div className="space-y-6">
        <ArtistOrderHeader commission={commission} plan={plan} menu={null} />
        <CommissionPurgeBanner
          purgedAt={commission.purgedAt}
          purgeAt={commission.purgeAt}
          finished={commission.status === 'COMPLETED'}
        />
        <CommissionHistoryList history={commission.history} />
      </div>
    );
  }

  if (wantsQuote || (keptOnQuote && commission.quoteAgreedAt)) {
    return (
      <QuoteReviewScreen
        commission={commission}
        menu={menu}
        onOpenOrder={() => setKeptOnQuote(false)}
      />
    );
  }

  const editable = isPlanEditable(commission.status);
  const closed = isOrderClosed(commission.status);
  const canPost = !closed && commission.status !== 'PENDING';

  const postUpdate = (final: boolean) => {
    form.setIsFinal(final);
    const title = document.getElementById(ORDER_COMPOSER_TITLE_ID);
    title?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    title?.focus({ preventScroll: true });
  };

  const fallbackTotal =
    commission.quote != null
      ? format.money(commission.quote, commission.currency)
      : commission.estimateLow != null
        ? format.range(
            commission.estimateLow,
            commission.estimateHigh,
            commission.currency,
          )
        : null;

  return (
    <div className="pb-10">
      <ArtistOrderHeader commission={commission} plan={plan} menu={menu}>
        {plan?.planned && plan.stages.length > 0 ? (
          <OrderStageStrip
            plan={plan}
            admin={admin}
            editable={editable}
            canMove={commission.status === 'IN_PROGRESS'}
          />
        ) : (
          <div className="h-4" aria-hidden />
        )}
      </ArtistOrderHeader>

      <CommissionPurgeBanner
        purgedAt={commission.purgedAt}
        purgeAt={commission.purgeAt}
        finished={commission.status === 'COMPLETED'}
      />

      <div className="mt-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          <OrderNowCard
            commission={commission}
            plan={plan}
            admin={admin}
            setStatus={(status) => detail.setStatus(status)}
            onPostUpdate={postUpdate}
          />
          <OrderRequestCard commission={commission} />
          <ArtistMoreRequests
            source={{ kind: 'order', id: commission.id }}
            client={{
              name: commission.clientName,
              email: commission.clientEmail,
              contactPlatform: commission.contactPlatform,
              contactValue: commission.contactValue,
            }}
          />
        </div>
        <aside className="space-y-4 lg:row-span-2">
          {plan && (!closed || plan.paid > 0) && (
            <OrderPaymentsCard
              plan={plan}
              admin={admin}
              fallbackTotal={fallbackTotal}
              editable={editable && plan.planned}
            />
          )}
          <OrderHistoryCard
            entries={orderHistory(commission, plan)}
            currency={commission.currency}
          />
        </aside>
        <div className="min-w-0 lg:col-start-1">
          <OrderUpdatesSection
            clientName={commission.clientName}
            progress={progress}
            notes={orderNotes(commission.comments)}
            form={form}
            upload={upload}
            defaultTitle={current?.label}
            canPost={canPost}
            onAddNote={(body) => detail.addNote(body, 'INTERNAL')}
          />
        </div>
      </div>
    </div>
  );
}
