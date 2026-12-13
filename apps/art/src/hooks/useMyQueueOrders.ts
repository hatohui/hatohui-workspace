'use client';

import { useMemo } from 'react';
import { useAuth } from '@hatohui/libs';
import { getMyCommissionsQueryKey, useMyCommissions } from '@hatohui/models';

export function useMyQueueOrders(artistId: string) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const params = { artistId };
  const query = useMyCommissions(params, {
    query: {
      enabled: Boolean(user),
      queryKey: [...getMyCommissionsQueryKey(params), user?.id ?? null],
    },
  });
  const orders = user ? (query.data?.data ?? null) : null;

  const accessCodeById = useMemo(() => {
    const codes = new Map<string, string>();
    for (const order of [...(orders?.active ?? []), ...(orders?.waiting ?? [])])
      codes.set(order.id, order.accessCode);
    return codes;
  }, [orders]);

  const [featured, ...otherActive] = orders?.active ?? [];
  const openCount =
    (orders?.active.length ?? 0) + (orders?.waiting.length ?? 0);

  return {
    user,
    isAuthLoading,
    email: orders?.email ?? '',
    isLoading: Boolean(user) && query.isPending,
    isError: Boolean(user) && query.isError,
    retry: () => void query.refetch(),
    featured: featured ?? null,
    otherActive,
    waiting: orders?.waiting ?? [],
    delivered: orders?.delivered ?? [],
    openCount,
    isEmpty:
      orders !== null && openCount === 0 && orders.delivered.length === 0,
    accessCodeById,
  };
}
