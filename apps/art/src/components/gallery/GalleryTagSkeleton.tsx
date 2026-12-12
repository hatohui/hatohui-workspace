import { Skeleton } from '@hatohui/ui';
import { GALLERY_TAG_SKELETON_WIDTHS } from '@/constants/gallery';

export function GalleryTagSkeleton() {
  return (
    <div aria-busy className="flex flex-wrap gap-2">
      {GALLERY_TAG_SKELETON_WIDTHS.map((width, index) => (
        <Skeleton
          key={index}
          style={{ width }}
          className="h-8 rounded-full bg-sunken"
        />
      ))}
    </div>
  );
}
