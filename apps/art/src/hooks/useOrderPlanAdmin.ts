'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  getCommissionQueryKey,
  getOrderPlanQueryKey,
  useAddOrderStage,
  useFinishOrderStage,
  useMarkOrderPaymentPaid,
  useMarkOrderPaymentUnpaid,
  useMoveOrderToStage,
  useOrderPlan,
  useStartOrderWork,
  useUpdateOrderStage,
  type OrderPlanDto,
} from '@hatohui/models';

/** The order's own stages and payment steps, with every artist action on them. */
export function useOrderPlanAdmin(id: string) {
  const queryClient = useQueryClient();
  const query = useOrderPlan(id);

  const onSuccess = (response: { data: OrderPlanDto }) => {
    queryClient.setQueryData(getOrderPlanQueryKey(id), response);
    return queryClient.invalidateQueries({
      queryKey: getCommissionQueryKey(id),
    });
  };
  const mutation = { mutation: { onSuccess } };

  const start = useStartOrderWork(mutation);
  const finish = useFinishOrderStage(mutation);
  const add = useAddOrderStage(mutation);
  const update = useUpdateOrderStage(mutation);
  const move = useMoveOrderToStage(mutation);
  const paid = useMarkOrderPaymentPaid(mutation);
  const unpaid = useMarkOrderPaymentUnpaid(mutation);

  return {
    plan: query.data?.data,
    isLoading: query.isPending,
    isError: query.isError,
    isBusy:
      start.isPending ||
      finish.isPending ||
      add.isPending ||
      update.isPending ||
      move.isPending ||
      paid.isPending ||
      unpaid.isPending,
    start: () => start.mutateAsync({ id }),
    finishCurrent: () => finish.mutateAsync({ id }),
    addStage: (label: string, afterStageId?: string) =>
      add.mutateAsync({ id, data: { label, afterStageId } }),
    renameStage: (stageId: string, label: string) =>
      update.mutateAsync({ id, stageId, data: { label } }),
    setSkipped: (stageId: string, skipped: boolean) =>
      update.mutateAsync({ id, stageId, data: { skipped } }),
    moveTo: (stageId: string) => move.mutateAsync({ id, stageId }),
    markPaid: (paymentId: string, note?: string) =>
      paid.mutateAsync({ id, paymentId, data: { note } }),
    markUnpaid: (paymentId: string) => unpaid.mutateAsync({ id, paymentId }),
  };
}

export type OrderPlanAdmin = ReturnType<typeof useOrderPlanAdmin>;
