'use client';

import { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useCloseCommissionOpening,
  useCommissionSettings,
  useCreateCommissionOpening,
  useMyCommissionOpenings,
  useOpenCommissionOpening,
  useUpdateCommissionOpening,
  type CommissionOpeningDto,
  type UpsertCommissionOpeningDto,
} from '@hatohui/models';
import { isActive } from '@/lib/openings';

const closedOrder = (a: CommissionOpeningDto, b: CommissionOpeningDto) =>
  (b.closedAt ?? b.createdAt).localeCompare(a.closedAt ?? a.createdAt);

/** The artist's openings: the one taking requests, the past ones, and the
 * actions on them. Closing declines requests, so every commission list
 * refreshes with it. */
export function useOpeningsPage() {
  const queryClient = useQueryClient();
  const list = useMyCommissionOpenings();
  const settings = useCommissionSettings();

  const refresh = () =>
    queryClient.invalidateQueries({
      predicate: (query) =>
        typeof query.queryKey[0] === 'string' &&
        query.queryKey[0].startsWith('/commission'),
    });

  const create = useCreateCommissionOpening({
    mutation: { onSuccess: refresh },
  });
  const update = useUpdateCommissionOpening({
    mutation: { onSuccess: refresh },
  });
  const open = useOpenCommissionOpening({ mutation: { onSuccess: refresh } });
  const close = useCloseCommissionOpening({
    mutation: { onSuccess: refresh },
  });

  const items = useMemo(() => list.data?.data ?? [], [list.data]);
  const active = items.find(isActive);
  const past = useMemo(
    () => items.filter((item) => item.status === 'CLOSED').sort(closedOrder),
    [items],
  );

  return {
    isLoading: list.isPending,
    isError: list.isError,
    retry: () => list.refetch(),
    active,
    past,
    declineEmailOn: settings.data?.data.declineEmail ?? false,
    isOpening: open.isPending,
    isClosing: close.isPending,
    create: (dto: UpsertCommissionOpeningDto) =>
      create.mutateAsync({ data: dto }),
    update: (id: string, dto: UpsertCommissionOpeningDto) =>
      update.mutateAsync({ id, data: dto }),
    openNow: (id: string) => open.mutateAsync({ id }),
    close: (id: string) => close.mutateAsync({ id }),
  };
}

export type OpeningsPage = ReturnType<typeof useOpeningsPage>;
