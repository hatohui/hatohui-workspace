'use client';

import { useMemo } from 'react';
import { usePublishedOrderForm } from '@hatohui/models';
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
) {
  const isEnabled = Boolean(artistId) && enabled;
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
