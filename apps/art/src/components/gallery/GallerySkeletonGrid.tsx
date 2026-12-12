import { Skeleton } from '@hatohui/ui';
import {
  GALLERY_SKELETON_TILE_ASPECTS,
  GALLERY_SKELETON_TILE_COUNT,
} from '@/constants/gallery';

export function GallerySkeletonGrid({ rows = 2 }: { rows?: number }) {
  const tiles = Array.from(
    { length: GALLERY_SKELETON_TILE_COUNT * rows },
    (_, index) =>
      GALLERY_SKELETON_TILE_ASPECTS[
        index % GALLERY_SKELETON_TILE_ASPECTS.length
      ],
  );

  return (
    <div
      aria-hidden
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5"
    >
      {tiles.map((aspect, index) => (
        <Skeleton
          key={index}
          style={{ aspectRatio: aspect }}
          className="w-full rounded-xl bg-sunken"
        />
      ))}
    </div>
  );
}
