'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '@hatohui/libs';
import { estimateOrderForm, type OrderFormAnswerDto } from '@hatohui/models';
import { ORDER_ESTIMATE_DEBOUNCE_MS } from '@/constants/commission';

export type EstimateMode = 'exact' | 'from' | 'range';

/** The server's price for the answers so far, as a number or a range. */
export function useOrderFormEstimate(
  artistId: string,
  formId: string | null,
  answers: OrderFormAnswerDto[],
  allowGalleryPost: boolean,
) {
  const body = useDebouncedValue(
    { formId, answers, allowGalleryPost },
    ORDER_ESTIMATE_DEBOUNCE_MS,
  );
  const query = useQuery({
    queryKey: ['order-form-estimate', artistId, body],
    queryFn: () =>
      estimateOrderForm(
        {
          formId: body.formId ?? '',
          answers: body.answers,
          allowGalleryPost: body.allowGalleryPost,
        },
        { artistId },
      ),
    enabled: Boolean(artistId && body.formId),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  });
  const estimate = formId ? query.data?.data : undefined;
  const isPriced = Boolean(
    estimate && (estimate.low > 0 || estimate.high !== 0),
  );
  const low = isPriced && estimate ? estimate.low : null;
  const high = isPriced && estimate ? estimate.high : null;
  const mode: EstimateMode | null =
    low === null
      ? null
      : high === null
        ? 'from'
        : high > low
          ? 'range'
          : 'exact';

  return {
    low,
    high,
    mode,
    isUpdating: query.isFetching,
  };
}
