'use client';

import { useTranslation } from '@hatohui/i18n';
import { Skeleton, cn } from '@hatohui/ui';
import { ORDER_EXAMPLE_COLUMNS } from '@/constants/commission';
import type { useCommissionExampleGallery } from '@/hooks/useCommissionExampleGallery';
import { MosaicGrid } from '@/components/shared/MosaicGrid';
import { GalleryLoadMore } from '@/components/gallery/GalleryLoadMore';
import { OrderExampleTile } from './OrderExampleTile';

export function OrderExamples({
  gallery,
}: {
  gallery: ReturnType<typeof useCommissionExampleGallery>;
}) {
  const { t } = useTranslation('art');

  return (
    <section aria-labelledby="order-examples-title" className="space-y-3">
      <p className="flex items-baseline gap-3">
        <span id="order-examples-title" className="text-[15px] font-semibold">
          {t('commission.order.examples')}
        </span>
        <span className="text-[13px] text-text-2">{gallery.title}</span>
      </p>
      {gallery.isLoading ? (
        <div aria-hidden className="grid grid-cols-2 gap-3">
          <Skeleton className="aspect-[3/4] rounded-xl bg-sunken" />
          <Skeleton className="aspect-square rounded-xl bg-sunken" />
        </div>
      ) : gallery.isEmpty ? (
        <p className="flex h-64 items-center justify-center rounded-xl bg-sunken px-6 text-center text-[13px] text-text-2">
          {t('commission.gallery.empty')}
        </p>
      ) : (
        <div
          aria-busy={gallery.isUpdating}
          className={cn(
            'transition-opacity',
            gallery.isUpdating && 'opacity-60',
          )}
        >
          <MosaicGrid
            items={gallery.items}
            uniform={ORDER_EXAMPLE_COLUMNS}
            getKey={(asset) => asset.id}
            renderItem={(asset) => (
              <OrderExampleTile
                asset={asset}
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="h-full w-full"
                onView={() =>
                  gallery.viewer.openAssets(
                    gallery.items,
                    gallery.items.indexOf(asset),
                  )
                }
              />
            )}
          />
          <GalleryLoadMore
            hasMore={gallery.hasMore}
            isFetchingMore={gallery.isFetchingMore}
            onLoadMore={gallery.loadMore}
          />
        </div>
      )}
    </section>
  );
}
