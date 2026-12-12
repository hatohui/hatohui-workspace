'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Palette, Upload } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button } from '@hatohui/ui';
import { COMMISSION_ROUTE } from '@/constants/navigation';
import { OUTLINE_BUTTON_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import type { useGalleryAssets } from '@/hooks/useGalleryAssets';
import { StateCard } from '@/components/shared/StateCard';
import { GallerySkeletonGrid } from './GallerySkeletonGrid';
import { GalleryLoadMore } from './GalleryLoadMore';

export function GalleryResults({
  gallery,
  isOwner,
  onUpload,
  children,
}: {
  gallery: ReturnType<typeof useGalleryAssets>;
  isOwner: boolean;
  onUpload: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation('art');

  if (gallery.isLoading) return <GallerySkeletonGrid rows={3} />;

  if (gallery.isError) {
    return (
      <StateCard
        title={t('gallery.errorTitle')}
        action={
          <Button className={PRIMARY_BUTTON_CLASS} onClick={gallery.retry}>
            {t('gallery.retry')}
          </Button>
        }
      />
    );
  }

  if (gallery.items.length === 0 && gallery.isFiltered) {
    return (
      <StateCard
        title={t('gallery.noResultsTitle')}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {gallery.tags.length > 0 && (
              <Button
                variant="outline"
                className={OUTLINE_BUTTON_CLASS}
                onClick={gallery.clearTags}
              >
                {t('gallery.clearTags')}
              </Button>
            )}
            {gallery.query.trim() !== '' && (
              <Button
                variant="outline"
                className={OUTLINE_BUTTON_CLASS}
                onClick={() => gallery.setQuery('')}
              >
                {t('gallery.clearSearch')}
              </Button>
            )}
          </div>
        }
      />
    );
  }

  if (gallery.items.length === 0) {
    return (
      <StateCard
        title={t('gallery.emptyTitle')}
        action={
          isOwner ? (
            <Button className={PRIMARY_BUTTON_CLASS} onClick={onUpload}>
              <Upload />
              {t('gallery.upload.cta')}
            </Button>
          ) : (
            <Button asChild className={PRIMARY_BUTTON_CLASS}>
              <Link href={COMMISSION_ROUTE}>
                <Palette />
                {t('gallery.emptyCta')}
              </Link>
            </Button>
          )
        }
      />
    );
  }

  return (
    <>
      {children}
      <GalleryLoadMore
        hasMore={gallery.hasMore}
        isFetchingMore={gallery.isFetchingMore}
        isError={gallery.isLoadMoreError}
        total={gallery.total}
        onLoadMore={gallery.loadMore}
      />
    </>
  );
}
