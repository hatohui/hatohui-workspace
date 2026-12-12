'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useCommissionExampleGallery } from '@/hooks/useCommissionExampleGallery';
import { galleryTileAspect } from '@/lib/justifiedRows';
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
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1">
        {gallery.items.map((asset, index) => (
          <li key={asset.id} className="shrink-0 snap-start">
            <OrderExampleTile
              asset={asset}
              sizes="60vw"
              className="h-64"
              style={{ aspectRatio: galleryTileAspect(asset) }}
              onView={() => gallery.viewer.openAssets(gallery.items, index)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
