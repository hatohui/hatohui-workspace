'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  getOrderMoreRequestQueryKey,
  useOrderMoreRequest,
  useRequestMorePiecesForOrder,
  type CommissionPublicDetailDto,
} from '@hatohui/models';
import { MoreRequestNote } from '@/components/shared/MoreRequestNote';

const FINISHED_STATUSES = new Set(['COMPLETED', 'CANCELLED', 'DECLINED']);

/** "Want more than one?" on the client's own order while it's under way. */
export function ClientMoreRequest({
  code,
  commission,
  className,
}: {
  code: string;
  commission: CommissionPublicDetailDto;
  className?: string;
}) {
  const queryClient = useQueryClient();
  const query = useOrderMoreRequest(code);
  const request = useRequestMorePiecesForOrder();

  if (
    commission.isViewersOrder === false ||
    FINISHED_STATUSES.has(commission.status) ||
    query.isPending
  ) {
    return null;
  }

  return (
    <MoreRequestNote
      className={className}
      sent={Boolean(query.data?.data.request)}
      onSend={async (message) => {
        await request.mutateAsync({
          code,
          data: { message: message || undefined },
        });
        await queryClient.invalidateQueries({
          queryKey: getOrderMoreRequestQueryKey(code),
        });
      }}
    />
  );
}
