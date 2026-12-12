'use client';

import { useIntersectionObserver } from '@hatohui/libs';
import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';
import { GALLERY_PREFETCH_MARGIN } from '@/constants/gallery';
import { OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { GallerySkeletonGrid } from './GallerySkeletonGrid';

export function GalleryLoadMore({
  hasMore,
  isFetchingMore,
  isError = false,
  total,
  onLoadMore,
}: {
  hasMore: boolean;
  isFetchingMore: boolean;
  isError?: boolean;
  total?: number;
  onLoadMore: () => void;
}) {
  const { t } = useTranslation('art');
  const sentinelRef = useIntersectionObserver(
    onLoadMore,
    hasMore && !isFetchingMore && !isError,
    GALLERY_PREFETCH_MARGIN,
  );

  if (!hasMore && !isFetchingMore) {
    return total ? (
      <p className="nums mt-8 text-center text-[13px] text-text-2">
        {t('gallery.end', { count: total })}
      </p>
    ) : null;
  }

  return (
    <div className="mt-2.5 flex flex-col items-center gap-3">
      <div ref={sentinelRef} className="h-1 w-full" />
      {isFetchingMore && (
        <div className="w-full">
          <span className="sr-only" role="status">
            {t('gallery.loadingMore')}
          </span>
          <GallerySkeletonGrid rows={1} />
        </div>
      )}
      {isError && !isFetchingMore && (
        <p role="alert" className="text-[15px] text-text-2">
          {t('gallery.loadMoreFailed')}
        </p>
      )}
      {!isFetchingMore && (
        <Button
          type="button"
          variant="outline"
          className={cn(OUTLINE_BUTTON_CLASS)}
          onClick={onLoadMore}
        >
          {isError ? t('gallery.retry') : t('gallery.loadMore')}
        </Button>
      )}
    </div>
  );
}
