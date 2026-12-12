'use client';

import { useState } from 'react';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useTranslation } from '@hatohui/i18n';
import { assets, getAssetsQueryKey } from '@hatohui/models';
import { COMMISSION_GALLERY_PAGE_SIZE } from '@/constants/commission';
import { GALLERY_TAG_PARAM } from '@/constants/gallery';
import { GALLERY_ROUTE } from '@/constants/navigation';
import type { useCommissionPricingEstimate } from './useCommissionPricingEstimate';
import { useImageViewer } from './useImageViewer';

type Pricing = ReturnType<typeof useCommissionPricingEstimate>;

export function useCommissionExampleGallery(
  artistId: string,
  pricing: Pricing,
  commissionTypeId: string,
) {
  const { t } = useTranslation('art');
  const viewer = useImageViewer();
  const selectedType = pricing.types.find(
    (type) => type.id === commissionTypeId,
  );
  const params = {
    tag: selectedType?.tagName ?? undefined,
    uploadedById: artistId,
    sort: 'newest' as const,
    pageSize: COMMISSION_GALLERY_PAGE_SIZE,
  };
  const query = useInfiniteQuery({
    queryKey: [...getAssetsQueryKey(params), 'infinite'],
    queryFn: ({ pageParam }) => assets({ ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.data.hasMore ? last.data.page + 1 : undefined,
    placeholderData: keepPreviousData,
  });
  const items = query.data?.pages.flatMap((page) => page.data.items) ?? [];
  const isEmpty =
    !query.isPending && !query.isPlaceholderData && items.length === 0;
  const [hasShownItems, setHasShownItems] = useState(false);
  if (items.length > 0 && !hasShownItems) setHasShownItems(true);

  return {
    title: selectedType
      ? t('commission.gallery.typeTitle', {
          type: t(`commission.type.${selectedType.key}.label`, {
            defaultValue: selectedType.label,
          }),
        })
      : t('commission.gallery.recentTitle'),
    items,
    total: query.data?.pages[0]?.data.total ?? 0,
    seeAllHref: selectedType?.tagName
      ? `${GALLERY_ROUTE}?${GALLERY_TAG_PARAM}=${encodeURIComponent(selectedType.tagName)}`
      : GALLERY_ROUTE,
    isLoading: query.isPending,
    isUpdating: query.isPlaceholderData,
    isEmpty,
    hasPlace: !isEmpty || hasShownItems,
    hasMore: query.hasNextPage,
    isFetchingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
    viewer,
  };
}
