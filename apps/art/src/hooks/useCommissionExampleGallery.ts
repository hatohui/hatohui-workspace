'use client';

import { useState } from 'react';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useTranslation } from '@hatohui/i18n';
import {
  assets,
  getAssetsQueryKey,
  type OrderFormAnswerDto,
  type OrderFormDto,
} from '@hatohui/models';
import { COMMISSION_GALLERY_PAGE_SIZE } from '@/constants/commission';
import { GALLERY_TAG_PARAM } from '@/constants/gallery';
import { GALLERY_ROUTE } from '@/constants/navigation';
import type { useCommissionPricingEstimate } from './useCommissionPricingEstimate';
import { useImageViewer } from './useImageViewer';

type Pricing = ReturnType<typeof useCommissionPricingEstimate>;

interface ExampleSource {
  form: OrderFormDto | null;
  answers: OrderFormAnswerDto[];
}

function useExamplesQuery(artistId: string, tags: string[], enabled: boolean) {
  const params = {
    tags: tags.length > 0 ? tags : undefined,
    uploadedById: artistId,
    sort: 'newest' as const,
    pageSize: COMMISSION_GALLERY_PAGE_SIZE,
  };
  return useInfiniteQuery({
    queryKey: [...getAssetsQueryKey(params), 'infinite'],
    queryFn: ({ pageParam }) => assets({ ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.data.hasMore ? last.data.page + 1 : undefined,
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** The type's examples, narrowed by the tags on the choices the client picked. */
export function useCommissionExampleGallery(
  artistId: string,
  pricing: Pricing,
  commissionTypeId: string,
  source: ExampleSource = { form: null, answers: [] },
) {
  const { t } = useTranslation('art');
  const viewer = useImageViewer();
  const selectedType = pricing.types.find(
    (type) => type.id === commissionTypeId,
  );
  const hidden = source.form?.examplesHidden ?? false;
  const baseTag = source.form?.exampleTag ?? selectedType?.tagName ?? null;
  const picked = new Set(source.answers.flatMap((a) => a.choiceIds ?? []));
  const choiceTags = [
    ...new Set(
      (source.form?.fields ?? []).flatMap((field) =>
        field.choices
          .filter((choice) => picked.has(choice.id) && choice.exampleTag)
          .map((choice) => choice.exampleTag as string),
      ),
    ),
  ].filter((tag) => tag !== baseTag);
  const baseTags = baseTag ? [baseTag] : [];
  const narrowed = useExamplesQuery(
    artistId,
    [...baseTags, ...choiceTags],
    !hidden,
  );
  const noExactMatch =
    choiceTags.length > 0 &&
    !narrowed.isPending &&
    !narrowed.isPlaceholderData &&
    (narrowed.data?.pages[0]?.data.total ?? 0) === 0;
  const closest = useExamplesQuery(artistId, baseTags, !hidden && noExactMatch);
  const query = noExactMatch ? closest : narrowed;
  const items = query.data?.pages.flatMap((page) => page.data.items) ?? [];
  const isEmpty =
    !query.isPending && !query.isPlaceholderData && items.length === 0;
  const [hasShownItems, setHasShownItems] = useState(false);
  if (items.length > 0 && !hasShownItems) setHasShownItems(true);

  const typeName = selectedType
    ? t(`commission.type.${selectedType.key}.label`, {
        defaultValue: selectedType.label,
      })
    : '';

  if (hidden) {
    return {
      title: '',
      items: [],
      total: 0,
      seeAllHref: GALLERY_ROUTE,
      isLoading: false,
      isUpdating: false,
      isEmpty: true,
      hasPlace: false,
      hasMore: false,
      isFetchingMore: false,
      loadMore: () => undefined,
      viewer,
    };
  }

  return {
    title: noExactMatch
      ? t('commission.gallery.closestMatch', { type: typeName })
      : selectedType
        ? t('commission.gallery.typeTitle', {
            type: t(`commission.type.${selectedType.key}.label`, {
              defaultValue: selectedType.label,
            }),
          })
        : t('commission.gallery.recentTitle'),
    items,
    total: query.data?.pages[0]?.data.total ?? 0,
    seeAllHref: baseTag
      ? `${GALLERY_ROUTE}?${GALLERY_TAG_PARAM}=${encodeURIComponent(baseTag)}`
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
