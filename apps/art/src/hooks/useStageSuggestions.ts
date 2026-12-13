'use client';

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@hatohui/i18n';
import {
  RunStageSuggestionsDtoLocale,
  StageIdeaStatus,
  getMyStageSuggestionsQueryKey,
  useDismissStageIdea,
  useMarkStageIdeaAdded,
  useMyStageSuggestions,
  useRunStageSuggestions,
  type StageIdeaDto,
  type StageSuggestionDto,
  type StageSuggestionsDto,
} from '@hatohui/models';
import type { FormScope } from './useOrderFormScopes';

export type SuggestionState = 'idle' | 'running' | 'failed' | 'limit' | 'none';

const LOCALES = Object.values(RunStageSuggestionsDtoLocale) as string[];

const paramsFor = (list: FormScope) => (list ? { commissionTypeId: list } : {});

/**
 * AI stage ideas for one list (a type's own, or the shared one). A list that
 * never had a run gets one when it opens; after that, runs are by hand.
 * Ideas change nothing until the artist adds one.
 */
export function useStageSuggestions(list: FormScope, enabled: boolean) {
  const { i18n } = useTranslation('art');
  const queryClient = useQueryClient();
  const params = paramsFor(list);
  const queryKey = getMyStageSuggestionsQueryKey(params);
  const query = useMyStageSuggestions(params, { query: { enabled } });
  const state = query.data?.data;
  const run = useRunStageSuggestions();
  const markAdded = useMarkStageIdeaAdded();
  const dismiss = useDismissStageIdea();
  const autoRan = useRef(new Set<string>());

  const locale = LOCALES.includes(i18n.language)
    ? (i18n.language as RunStageSuggestionsDtoLocale)
    : RunStageSuggestionsDtoLocale.en;

  const start = () =>
    run.mutate(
      { data: { locale }, params },
      {
        onSuccess: (response) => {
          const { latest, finishedOrders, limitReached } = response.data;
          queryClient.setQueryData(queryKey, {
            ...response,
            data: { latest, finishedOrders, limitReached },
          });
        },
      },
    );

  const listKey = list ?? '';
  const neverRan = !!state && state.latest === null && !state.limitReached;
  useEffect(() => {
    if (!enabled || !neverRan || autoRan.current.has(listKey)) return;
    autoRan.current.add(listKey);
    start();
    // start reads the latest params; the list key is what matters here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, neverRan, listKey]);

  const setIdea = (idea: StageIdeaDto, status: StageIdeaStatus) => {
    const latest = state?.latest;
    if (!latest) return;
    queryClient.setQueryData(
      queryKey,
      (old: { data: StageSuggestionsDto } | undefined) =>
        old && {
          ...old,
          data: {
            ...old.data,
            latest: withStatus(latest, idea.id, status),
          },
        },
    );
    const mutation = status === StageIdeaStatus.ADDED ? markAdded : dismiss;
    mutation.mutate(
      { suggestionId: latest.id, ideaId: idea.id },
      { onError: () => void query.refetch() },
    );
  };

  const lastRun = run.data?.data;
  const status: SuggestionState = run.isPending
    ? 'running'
    : run.isError || lastRun?.failed
      ? 'failed'
      : state?.limitReached
        ? 'limit'
        : lastRun?.latest && lastRun.latest.ideas.length === 0
          ? 'none'
          : 'idle';

  return {
    status,
    ideas: pendingOf(state?.latest),
    finishedOrders: state?.finishedOrders ?? 0,
    isReady: !!state,
    run: start,
    markAdded: (idea: StageIdeaDto) => setIdea(idea, StageIdeaStatus.ADDED),
    dismiss: (idea: StageIdeaDto) => setIdea(idea, StageIdeaStatus.DISMISSED),
  };
}

function pendingOf(latest: StageSuggestionDto | null | undefined) {
  return (latest?.ideas ?? []).filter(
    (idea) => idea.status === StageIdeaStatus.PENDING,
  );
}

function withStatus(
  latest: StageSuggestionDto,
  ideaId: string,
  status: StageIdeaStatus,
): StageSuggestionDto {
  return {
    ...latest,
    ideas: latest.ideas.map((idea) =>
      idea.id === ideaId ? { ...idea, status } : idea,
    ),
  };
}
