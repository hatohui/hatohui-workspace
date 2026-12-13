'use client';

import { useMemo } from 'react';
import {
  useCommissionQueue as useCommissionQueueQuery,
  type CommissionQueueItemDto,
  type QueueStage,
} from '@hatohui/models';
import { QUEUE_COLUMN_ORDER } from '@/constants/queue';

export interface QueueColumn {
  stage: QueueStage;
  items: CommissionQueueItemDto[];
}

export function useCommissionQueue(artistId: string) {
  const query = useCommissionQueueQuery({ artistId });
  const items = useMemo(() => query.data?.data.items ?? [], [query.data]);
  const columns = useMemo<QueueColumn[]>(
    () =>
      QUEUE_COLUMN_ORDER.map((stage) => ({
        stage,
        items: items.filter((item) => item.stage === stage),
      })),
    [items],
  );

  return {
    items,
    columns,
    isLoading: query.isPending,
    isError: query.isError,
    retry: () => void query.refetch(),
  };
}
