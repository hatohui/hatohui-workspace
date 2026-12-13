'use client';

import { useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getPublishedOrderFormQueryOptions,
  usePublishedOrderForm,
} from '@hatohui/models';
import { COMMISSION_PRICING_STALE_MS } from '@/constants/commission';
import { layoutOf } from '@/lib/order-form';

/**
 * The artist's published order form for a type (their default form when the
 * type has none), split into the places the order steps show it.
 */
export function useOrderFormSchema(
  artistId: string,
  commissionTypeId: string,
  enabled: boolean,
  /** Types to fetch ahead, so picking one shows its questions at once. */
  aheadTypeIds: readonly string[] = [],
) {
  const queryClient = useQueryClient();
  const isEnabled = Boolean(artistId) && enabled;
  const ahead = aheadTypeIds.join(',');

  useEffect(() => {
    if (!artistId || !ahead) return;
    for (const typeId of ahead.split(',')) {
      void queryClient.prefetchQuery(
        getPublishedOrderFormQueryOptions(
          { artistId, commissionTypeId: typeId },
          { query: { staleTime: COMMISSION_PRICING_STALE_MS } },
        ),
      );
    }
  }, [artistId, ahead, queryClient]);

  const query = usePublishedOrderForm(
    {
      artistId,
      commissionTypeId: commissionTypeId || undefined,
    },
    { query: { enabled: isEnabled, staleTime: COMMISSION_PRICING_STALE_MS } },
  );
  const form = query.data?.data ?? null;
  const layout = useMemo(() => layoutOf(form), [form]);

  return {
    layout,
    isLoading: isEnabled && query.isPending,
    isError: isEnabled && query.isError,
    refetch: () => void query.refetch(),
  };
}
