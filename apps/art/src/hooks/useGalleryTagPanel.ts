'use client';

import { useMemo, useState } from 'react';
import { useGalleryTags, type TagSuggestionDto } from '@hatohui/models';
import {
  GALLERY_TAG_PANEL_COLLAPSED_LIMIT,
  type GalleryTagSort,
} from '@/constants/gallery';
import type { useGalleryAssets } from './useGalleryAssets';

type Gallery = ReturnType<typeof useGalleryAssets>;

const TAG_SORTERS: Record<
  GalleryTagSort,
  (a: TagSuggestionDto, b: TagSuggestionDto) => number
> = {
  mostUsed: (a, b) =>
    b.usageCount - a.usageCount || a.name.localeCompare(b.name),
  az: (a, b) => a.name.localeCompare(b.name),
  za: (a, b) => b.name.localeCompare(a.name),
};

export function useGalleryTagPanel(gallery: Gallery) {
  const [find, setFind] = useState('');
  const [sort, setSort] = useState<GalleryTagSort>('mostUsed');
  const [isShowingAll, setIsShowingAll] = useState(false);
  const tagsQuery = useGalleryTags({ uploadedById: gallery.artistId });
  const all = useMemo(() => tagsQuery.data?.data ?? [], [tagsQuery.data]);

  const needle = find.trim().toLowerCase();
  const matches = (tag: TagSuggestionDto) =>
    !gallery.tags.includes(tag.name) && tag.name.toLowerCase().includes(needle);

  const picked = gallery.tags.map(
    (name) =>
      all.find((tag) => tag.name === name) ?? {
        name,
        usageCount: 0,
        commissionTypeLabel: null,
      },
  );
  const types = all
    .filter((tag) => tag.commissionTypeLabel !== null && matches(tag))
    .sort(TAG_SORTERS.mostUsed);
  const sortedOwn = all
    .filter((tag) => tag.commissionTypeLabel === null && matches(tag))
    .sort(TAG_SORTERS[sort]);
  const isLong =
    needle === '' && sortedOwn.length > GALLERY_TAG_PANEL_COLLAPSED_LIMIT;
  const own =
    isLong && !isShowingAll
      ? sortedOwn.slice(0, GALLERY_TAG_PANEL_COLLAPSED_LIMIT)
      : sortedOwn;

  return {
    find,
    setFind,
    sort,
    setSort,
    picked,
    types,
    own,
    isLong,
    isShowingAll,
    toggleShowAll: () => setIsShowingAll((value) => !value),
    hasNoMatches: needle !== '' && types.length === 0 && sortedOwn.length === 0,
    isEmpty: !tagsQuery.isPending && all.length === 0,
    isLoading: tagsQuery.isPending,
    isError: tagsQuery.isError,
    retry: () => void tagsQuery.refetch(),
    toggle: gallery.toggleTag,
    clear: gallery.clearTags,
  };
}
