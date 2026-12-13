'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  getCommissionQueryKey,
  getOrderPlanQueryKey,
  getQuoteReviewQueryKey,
  useDiscardQuoteDraft,
  useDraftQuoteAgain,
  useMarkQuoteAgreed,
  useQuoteReview,
  useSendQuotePlan,
  type QuoteReviewDto,
  type SendQuotePlanDto,
} from '@hatohui/models';
import { DRAFT_POLL_MS } from '@/lib/quote-review';

/** An accepted order's quote, with every artist action on it. */
export function useQuoteReviewAdmin(id: string) {
  const queryClient = useQueryClient();
  const query = useQuoteReview(id, {
    query: {
      refetchInterval: (current) =>
        current.state.data?.data.state === 'DRAFTING' ? DRAFT_POLL_MS : false,
    },
  });

  const onSuccess = (response: { data: QuoteReviewDto }) => {
    queryClient.setQueryData(getQuoteReviewQueryKey(id), response);
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: getCommissionQueryKey(id) }),
      queryClient.invalidateQueries({ queryKey: getOrderPlanQueryKey(id) }),
    ]);
  };
  const mutation = { mutation: { onSuccess } };

  const draft = useDraftQuoteAgain(mutation);
  const discard = useDiscardQuoteDraft(mutation);
  const send = useSendQuotePlan(mutation);
  const agree = useMarkQuoteAgreed(mutation);

  return {
    review: query.data?.data,
    isLoading: query.isPending,
    isError: query.isError,
    retry: () => query.refetch(),
    isDrafting: draft.isPending,
    isDiscarding: discard.isPending,
    isSending: send.isPending,
    isAgreeing: agree.isPending,
    draftAgain: () => draft.mutateAsync({ id }),
    discard: () => discard.mutateAsync({ id }),
    send: (data: SendQuotePlanDto) => send.mutateAsync({ id, data }),
    markAgreed: () => agree.mutateAsync({ id }),
  };
}

export type QuoteReviewAdmin = ReturnType<typeof useQuoteReviewAdmin>;
