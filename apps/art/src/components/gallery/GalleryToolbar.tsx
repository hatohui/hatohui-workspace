'use client';

import type { ReactNode } from 'react';
import { useTranslation } from '@hatohui/i18n';
import { GALLERY_ART_SORTS } from '@/constants/gallery';
import type { useGalleryAssets } from '@/hooks/useGalleryAssets';
import { SortMenu } from '@/components/shared/SortMenu';
import { GallerySearch } from './GallerySearch';
import { GalleryTagsButton } from './GalleryTagsButton';

export function GalleryToolbar({
  gallery,
  tagsButtonClassName,
  onShowTags,
  ownerActions,
}: {
  gallery: ReturnType<typeof useGalleryAssets>;
  tagsButtonClassName?: string;
  onShowTags: () => void;
  ownerActions?: ReactNode;
}) {
  const { t } = useTranslation('art');
  const showCount = !gallery.isLoading && !gallery.isError;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex w-full min-w-0 gap-2 sm:w-auto sm:max-w-[400px] sm:flex-1">
        <GallerySearch gallery={gallery} />
        <GalleryTagsButton
          count={gallery.tags.length}
          onClick={onShowTags}
          className={tagsButtonClassName}
        />
      </div>
      <p
        aria-live="polite"
        className="nums mr-auto text-[15px] text-text-2 sm:mr-0 sm:ml-2"
      >
        {showCount && t('gallery.count', { count: gallery.total })}
      </p>
      <SortMenu
        label={t('gallery.artSort.label')}
        value={gallery.sort}
        onChange={gallery.setSort}
        options={GALLERY_ART_SORTS.map((value) => ({
          value,
          label: t(`gallery.artSort.${value}`),
        }))}
      />
      {ownerActions && (
        <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
          {ownerActions}
        </div>
      )}
    </div>
  );
}
