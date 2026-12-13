'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { MyCommissionDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import { queueOrderPath } from '@/constants/queue';
import { useMyOrderLabels } from '@/hooks/useMyOrderLabels';
import { MyOrderThumb } from './MyOrderThumb';

export function MyOrderRow({
  order,
  isWaiting,
}: {
  order: MyCommissionDto;
  isWaiting: boolean;
}) {
  const labels = useMyOrderLabels();

  return (
    <Link
      href={queueOrderPath(order.accessCode)}
      className={cn(
        CARD_CLASS,
        'flex items-center gap-4 p-4 transition-shadow duration-200 ease-out hover:shadow-raised focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
      )}
    >
      <MyOrderThumb src={order.imageUrl} sizes="64px" className="size-16" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">
          {labels.type(order)}
        </span>
        <span className="block text-[13px] text-text-2">
          {isWaiting ? labels.waiting(order) : labels.where(order)}
        </span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-text-2" aria-hidden />
    </Link>
  );
}
