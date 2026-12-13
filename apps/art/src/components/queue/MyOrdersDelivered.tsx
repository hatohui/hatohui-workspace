'use client';

import Link from 'next/link';
import { useTranslation } from '@hatohui/i18n';
import type { MyCommissionDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import { queueOrderPath } from '@/constants/queue';
import { useMyOrderLabels } from '@/hooks/useMyOrderLabels';
import { MyOrderThumb } from './MyOrderThumb';

export function MyOrdersDelivered({ orders }: { orders: MyCommissionDto[] }) {
  const { t } = useTranslation('art');
  const labels = useMyOrderLabels();

  return (
    <section
      aria-labelledby="my-orders-delivered"
      className={cn(CARD_CLASS, 'space-y-3 p-4')}
    >
      <h3
        id="my-orders-delivered"
        className="flex items-baseline gap-2 text-[15px] font-semibold"
      >
        {t('queue.mine.delivered')}
        <span className="nums font-normal text-text-2">{orders.length}</span>
      </h3>
      <ul className="flex flex-wrap gap-x-6 gap-y-3">
        {orders.map((order) => (
          <li key={order.id}>
            <Link
              href={queueOrderPath(order.accessCode)}
              className="flex min-h-11 items-center gap-3 rounded-lg pr-2 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <MyOrderThumb
                src={order.imageUrl}
                sizes="64px"
                className="size-16"
              />
              <span>
                <span className="block text-[15px] font-medium">
                  {labels.type(order)}
                </span>
                <span className="nums block text-[13px] text-text-2">
                  {labels.delivered(order)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
