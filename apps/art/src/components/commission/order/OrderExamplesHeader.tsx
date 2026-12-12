'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import type { useCommissionExampleGallery } from '@/hooks/useCommissionExampleGallery';

export function OrderExamplesHeader({
  id,
  gallery,
  stacked = false,
}: {
  id: string;
  gallery: ReturnType<typeof useCommissionExampleGallery>;
  stacked?: boolean;
}) {
  const { t } = useTranslation('art');

  return (
    <div className="flex items-center justify-between gap-3">
      <p
        className={cn(
          'min-w-0',
          stacked ? 'flex flex-col' : 'flex items-baseline gap-3',
        )}
      >
        <span id={id} className="text-[15px] font-semibold">
          {t('commission.order.examples')}
        </span>
        <span className="truncate text-[13px] text-text-2">
          {gallery.title}
        </span>
      </p>
      {gallery.total > 0 && (
        <Link
          href={gallery.seeAllHref}
          className="nums flex min-h-11 shrink-0 items-center gap-1 rounded-lg text-[13px] font-semibold focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {t('commission.order.seeAll', { count: gallery.total })}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
