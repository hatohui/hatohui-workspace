'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '@hatohui/libs';
import {
  getArtistDashboardQueryKey,
  getCommissionInboxCountsQueryKey,
  getCommissionsQueryKey,
  updateCommissionStatus,
  useCommissionInboxCounts,
  useCommissions,
  useSetCommissionPriorityOrder,
  type CommissionDto,
  type CommissionsParams,
  type commissionsResponse,
} from '@hatohui/models';
import {
  INBOX_PAGE_SIZE,
  INBOX_SORT_QUERY,
  INBOX_TAB_VIEWS,
  moveId,
  type InboxSort,
  type InboxTab,
} from '@/lib/requests-inbox';

type Status = CommissionDto['status'];

export function useRequestsInbox() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<InboxTab>('pending');
  const [sort, setSort] = useState<InboxSort>('firstCome');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);

  // Custom order only means something for the pending pile.
  const effectiveSort: InboxSort =
    tab === 'pending' ? sort : sort === 'custom' ? 'firstCome' : sort;
  const params: CommissionsParams = {
    view: INBOX_TAB_VIEWS[tab],
    query: debouncedQuery || undefined,
    ...INBOX_SORT_QUERY[effectiveSort],
    page,
    pageSize: INBOX_PAGE_SIZE,
  };
  const listKey = getCommissionsQueryKey(params);
  const list = useCommissions(params, {
    query: { placeholderData: (previous) => previous },
  });
  const counts = useCommissionInboxCounts();
  const reorder = useSetCommissionPriorityOrder();

  const items = list.data?.data.items ?? [];

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getCommissionsQueryKey() }),
      queryClient.invalidateQueries({
        queryKey: getCommissionInboxCountsQueryKey(),
      }),
      queryClient.invalidateQueries({
        queryKey: getArtistDashboardQueryKey(),
      }),
    ]);
  };

  /// Takes the request off this tab at once, then saves the new status.
  const setStatus = async (id: string, status: Status, note?: string) => {
    setBusyIds((ids) => [...ids, id]);
    const previous = queryClient.getQueryData<commissionsResponse>(listKey);
    queryClient.setQueryData<commissionsResponse>(
      listKey,
      (old) =>
        old && {
          ...old,
          data: {
            ...old.data,
            items: old.data.items.filter((item) => item.id !== id),
            total: Math.max(0, old.data.total - 1),
          },
        },
    );
    try {
      await updateCommissionStatus(id, { status, note });
    } catch (error) {
      if (previous) queryClient.setQueryData(listKey, previous);
      throw error;
    } finally {
      setBusyIds((ids) => ids.filter((value) => value !== id));
      void refresh();
    }
  };

  const move = (from: string, to: string) => {
    const ids = moveId(
      items.map((item) => item.id),
      from,
      to,
    );
    const byId = new Map(items.map((item) => [item.id, item]));
    queryClient.setQueryData<commissionsResponse>(
      listKey,
      (old) =>
        old && {
          ...old,
          data: {
            ...old.data,
            items: ids
              .map((id) => byId.get(id))
              .filter((item): item is CommissionDto => item !== undefined),
          },
        },
    );
    return reorder.mutateAsync({ data: { ids } }).catch((error: unknown) => {
      void queryClient.invalidateQueries({ queryKey: listKey });
      throw error;
    });
  };

  const countsData = counts.data?.data;

  return {
    tab,
    setTab: (value: InboxTab) => {
      setTab(value);
      setPage(1);
    },
    sort: effectiveSort,
    setSort: (value: InboxSort) => {
      setSort(value);
      setPage(1);
    },
    query,
    searched: debouncedQuery,
    setQuery: (value: string) => {
      setQuery(value);
      setPage(1);
    },
    page,
    setPage,
    items,
    total: list.data?.data.total ?? 0,
    hasMore: list.data?.data.hasMore ?? false,
    isLoading: list.isPending,
    isError: list.isError && !list.data,
    isRetrying: list.isFetching,
    retry: () => void list.refetch(),
    counts: {
      pending: countsData?.pending ?? null,
      accepted: countsData?.accepted ?? null,
      declined: countsData?.declined ?? null,
    },
    isBusy: (id: string) => busyIds.includes(id),
    setStatus,
    move,
  };
}
