'use client';

import type { AssetDto } from '@hatohui/models';
import { GALLERY_UNIFORM_COLUMNS } from '@/constants/gallery';
import type { useGallerySelection } from '@/hooks/useGallerySelection';
import { useStaggerReveal } from '@/hooks/useStaggerReveal';
import { MosaicGrid } from '@/components/shared/MosaicGrid';
import { GalleryCard } from './GalleryCard';

export function GalleryMosaic({
  items,
  itemsKey,
  isOwner,
  selection,
  onView,
  onAddToProject,
  onEdit,
}: {
  items: AssetDto[];
  itemsKey: string;
  isOwner: boolean;
  selection: ReturnType<typeof useGallerySelection>;
  onView: (asset: AssetDto) => void;
  onAddToProject: (asset: AssetDto) => void;
  onEdit: (asset: AssetDto) => void;
}) {
  const gridRef = useStaggerReveal<HTMLDivElement>('[data-reveal]', [itemsKey]);

  return (
    <div ref={gridRef}>
      <MosaicGrid
        items={items}
        uniform={GALLERY_UNIFORM_COLUMNS}
        getKey={(asset) => asset.id}
        renderItem={(asset) => (
          <GalleryCard
            key={asset.id}
            asset={asset}
            isAdmin={isOwner}
            onAddToProject={() => onAddToProject(asset)}
            onEdit={() => onEdit(asset)}
            onView={() => onView(asset)}
            selection={
              selection.isSelecting
                ? {
                    selected: selection.isSelected(asset.id),
                    onToggle: () => selection.toggle(asset.id),
                  }
                : undefined
            }
          />
        )}
      />
    </div>
  );
}
