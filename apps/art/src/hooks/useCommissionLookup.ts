'use client';

import {
  ApiError,
  useLookupCommissionByCode,
  useAddClientCommissionNote,
  useApproveCommissionProgress,
  useAgreeToQuote,
  getLookupCommissionByCodeQueryKey,
  getCommissionProgressByCodeQueryKey,
} from '@hatohui/models';
import { useQueryClient } from '@tanstack/react-query';
import { HTTP_NOT_FOUND } from '@/constants/queue';
import type { CommentInput } from './useCommentComposer';

export function useCommissionCodeLookup(code: string) {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getLookupCommissionByCodeQueryKey(code),
    });
  const invalidateProgress = () =>
    queryClient.invalidateQueries({
      queryKey: getCommissionProgressByCodeQueryKey(code),
    });

  const detailQuery = useLookupCommissionByCode(code, {
    query: { retry: false },
  });
  const addNote = useAddClientCommissionNote({
    mutation: { onSuccess: invalidate },
  });
  const approve = useApproveCommissionProgress({
    mutation: {
      onSuccess: () => Promise.all([invalidate(), invalidateProgress()]),
    },
  });

  const agree = useAgreeToQuote({
    mutation: {
      onSuccess: () => Promise.all([invalidate(), invalidateProgress()]),
    },
  });

  return {
    commission: detailQuery.data?.data,
    isLoading: detailQuery.isPending,
    isMissing:
      detailQuery.error instanceof ApiError &&
      detailQuery.error.status === HTTP_NOT_FOUND,
    hasFailed: detailQuery.isError,
    isRetrying: detailQuery.isFetching,
    retry: () => void detailQuery.refetch(),

    addNote: async (input: CommentInput, progressId?: string) => {
      await addNote.mutateAsync({ code, data: { ...input, progressId } });
      if (progressId) await invalidateProgress();
    },

    approve: (progressId: string) =>
      approve.mutateAsync({ code, id: progressId }),
    approvingId: approve.isPending ? approve.variables.id : null,

    agree: () => agree.mutateAsync({ code }),
    isAgreeing: agree.isPending,
  };
}
