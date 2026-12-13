'use client';

import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { MyCommissionDto } from '@hatohui/models';
import { Button, cn } from '@hatohui/ui';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import { queueOrderPath } from '@/constants/queue';
import { useMyOrderLabels } from '@/hooks/useMyOrderLabels';
import { MyOrderThumb } from './MyOrderThumb';
import { MyOrderTracker } from './MyOrderTracker';

export function MyOrderFeature({ order }: { order: MyCommissionDto }) {
  const { t } = useTranslation('art');
  const labels = useMyOrderLabels();
  const due = labels.due(order);

  return (
    <article
      className={cn(
        CARD_CLASS,
        'grid grid-cols-1 gap-5 p-4 sm:grid-cols-[192px_1fr] sm:gap-6 sm:p-5',
      )}
    >
      <div className="flex gap-4 sm:contents">
        <MyOrderThumb
          src={order.imageUrl}
          sizes="(min-width: 640px) 192px, 96px"
          className="aspect-[4/5] w-24 sm:h-60 sm:w-48 sm:aspect-auto"
        />
        <div className="min-w-0 space-y-1 sm:hidden">
          <OrderTitle order={order} />
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <div className="hidden space-y-1 sm:block">
          <OrderTitle order={order} />
        </div>
        <MyOrderTracker step={order.queue?.progressStep ?? 1} />
        <div className="mt-auto flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {due && (
            <p className="flex items-center gap-2 text-[15px]">
              <Clock className="size-4 shrink-0" aria-hidden />
              {due}
            </p>
          )}
          <Button
            asChild
            className={cn(PRIMARY_BUTTON_CLASS, 'w-full sm:ml-auto sm:w-auto')}
          >
            <Link href={queueOrderPath(order.accessCode)}>
              {t('queue.mine.open')}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

function OrderTitle({ order }: { order: MyCommissionDto }) {
  const labels = useMyOrderLabels();

  return (
    <>
      <p className="nums text-[12px] font-semibold tracking-[0.12em] text-text-2">
        {order.publicCode}
      </p>
      <h3 className="font-serif text-[26px] leading-tight font-semibold sm:text-[30px]">
        {labels.type(order)}
      </h3>
      <p className="text-[15px] text-text-2">{labels.where(order)}</p>
    </>
  );
}
