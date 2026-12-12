'use client';

import { useTranslation } from '@hatohui/i18n';
import { Skeleton, cn } from '@hatohui/ui';
import { ORDER_STRIP_SKELETON_COUNT } from '@/constants/commission';
import type { useCommissionExampleGallery } from '@/hooks/useCommissionExampleGallery';
import { OrderExampleTile } from './OrderExampleTile';

export function OrderExampleStrip({
  gallery,
}: {
  gallery: ReturnType<typeof useCommissionExampleGallery>;
}) {
  const { t } = useTranslation('art');

  return (
    <section aria-labelledby="order-strip-title" className="space-y-2">
      <div>
        <p id="order-strip-title" className="text-[15px] font-semibold">
          {t('commission.order.examples')}
        </p>
        <p className="text-[13px] text-text-2">{gallery.title}</p>
      </div>
      {gallery.isEmpty ? (
        <p className="flex h-[260px] items-center justify-center rounded-xl bg-sunken px-6 text-center text-[13px] text-text-2">
          {t('commission.gallery.empty')}
        </p>
      ) : (
        <ul
          aria-busy={gallery.isLoading || gallery.isUpdating}
          className={cn(
            '-mx-4 flex h-[260px] snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-1 transition-opacity [scrollbar-width:none] sm:-mx-10 sm:scroll-px-10 sm:px-10 [&::-webkit-scrollbar]:hidden',
            gallery.isUpdating && 'opacity-60',
          )}
        >
          {gallery.isLoading
            ? Array.from({ length: ORDER_STRIP_SKELETON_COUNT }, (_, index) => (
                <li key={index} aria-hidden className="shrink-0">
                  <Skeleton className="h-64 w-[min(62vw,13rem)] rounded-xl bg-sunken" />
                </li>
              ))
            : gallery.items.map((asset, index) => (
                <li key={asset.id} className="shrink-0 snap-start">
                  <OrderExampleTile
                    asset={asset}
                    sizes="240px"
                    className="h-64 w-[min(62vw,13rem)]"
                    onView={() =>
                      gallery.viewer.openAssets(gallery.items, index)
                    }
                  />
                </li>
              ))}
        </ul>
      )}
    </section>
  );
}
