'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getMyStagePlanQueryKey,
  useMyStagePlan,
  useSaveStagePlan,
  useUseSharedStagePlan,
  type StagePlanDto,
} from '@hatohui/models';
import {
  ORDER_FORM_HISTORY_LIMIT,
  ORDER_FORM_SAVE_DEBOUNCE_MS,
} from '@/constants/commission';
import {
  canSaveStagePlan,
  checkPayments,
  toSaveStagePlan,
  toStagePlanDoc,
  type StagePlanDoc,
} from '@/lib/stage-plan';
import type { FormScope } from './useOrderFormScopes';

export type StagePlanStatus = 'saved' | 'saving' | 'error';

interface Edited {
  scope: FormScope;
  /** The list the edits save to: the type's own, or the shared one */
  target: FormScope;
  doc: StagePlanDoc;
  history: { doc: StagePlanDoc; label: string }[];
  /** Typing in one box counts as one edit for Undo */
  coalesce: string | null;
}

const paramsFor = (scope: FormScope) =>
  scope ? { commissionTypeId: scope } : {};

/**
 * The stages and payment steps a scope follows. Edits apply at once and save
 * themselves after a pause. A type on the shared list edits that list.
 */
export function useStagePlan(scope: FormScope, enabled: boolean) {
  const queryClient = useQueryClient();
  const query = useMyStagePlan(paramsFor(scope), {
    query: { enabled, staleTime: Infinity },
  });
  const server = query.data?.data;
  const saveMutation = useSaveStagePlan();
  const sharedMutation = useUseSharedStagePlan();

  const [edited, setEditedState] = useState<Edited | null>(null);
  // Mirrors `edited` for handlers that outlive a render, such as a toast's Undo.
  const editedRef = useRef<Edited | null>(null);
  const setEdited = (next: Edited | null) => {
    editedRef.current = next;
    setEditedState(next);
  };
  const [status, setStatus] = useState<StagePlanStatus>('saved');
  const [isCopying, setIsCopying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSave = useRef<(() => Promise<void>) | null>(null);

  // A scope's local copy wins once edited; until then the server's shows.
  const isEdited = edited?.scope === scope;
  const fromServer = useServerDoc(server, scope);
  const doc = isEdited ? edited.doc : fromServer;
  const history = isEdited ? edited.history : [];

  const refreshAll = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: [getMyStagePlanQueryKey()[0]],
      }),
    [queryClient],
  );

  const save = useCallback(
    (next: StagePlanDoc, target: FormScope) => {
      if (timer.current) clearTimeout(timer.current);
      if (!canSaveStagePlan(next)) return;
      const run = async () => {
        setStatus('saving');
        try {
          await saveMutation.mutateAsync({
            data: toSaveStagePlan(next),
            params: paramsFor(target),
          });
          setStatus('saved');
          void refreshAll();
        } catch {
          setStatus('error');
        }
      };
      lastSave.current = run;
      setStatus('saving');
      timer.current = setTimeout(() => void run(), ORDER_FORM_SAVE_DEBOUNCE_MS);
    },
    [saveMutation, refreshAll],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const saveTarget: FormScope = server?.ownList ? scope : null;

  /**
   * Applies an edit; `label` names it for Undo ("removing Sketch"). Edits that
   * share a `coalesce` key in a row, like typing in one box, undo together.
   */
  const change = (
    label: string,
    recipe: (current: StagePlanDoc) => StagePlanDoc,
    coalesce?: string,
  ) => {
    if (!doc) return;
    const next = recipe(doc);
    const merge =
      !!coalesce && isEdited && edited.coalesce === coalesce && history.length;
    setEdited({
      scope,
      target: saveTarget,
      doc: next,
      history: merge
        ? history
        : [{ doc, label }, ...history].slice(0, ORDER_FORM_HISTORY_LIMIT),
      coalesce: coalesce ?? null,
    });
    save(next, saveTarget);
  };

  const undo = () => {
    const current = editedRef.current;
    const [previous, ...rest] = current?.history ?? [];
    if (!current || !previous) return;
    setEdited({
      ...current,
      doc: previous.doc,
      history: rest,
      coalesce: null,
    });
    save(previous.doc, current.target);
  };

  /** Gives a type its own list, starting from the one it follows now. */
  const makeOwnCopy = async () => {
    if (!doc || !scope) return false;
    setIsCopying(true);
    try {
      await saveMutation.mutateAsync({
        data: toSaveStagePlan(doc),
        params: paramsFor(scope),
      });
      await refreshAll();
      return true;
    } catch {
      return false;
    } finally {
      setIsCopying(false);
    }
  };

  /** Deletes a type's own list so it follows the shared one again. */
  const switchToShared = async () => {
    if (!scope) return false;
    try {
      await sharedMutation.mutateAsync({ params: { commissionTypeId: scope } });
      setEdited(null);
      await refreshAll();
      return true;
    } catch {
      return false;
    }
  };

  return {
    doc,
    check: doc ? checkPayments(doc) : null,
    ownList: server?.ownList ?? false,
    sharedTypeIds: server?.sharedTypeIds ?? [],
    status,
    retrySave: () => void lastSave.current?.(),
    change,
    undo,
    undoLabel: history[0]?.label ?? null,
    makeOwnCopy,
    isCopying,
    switchToShared,
    isSwitching: sharedMutation.isPending,
    isLoading: enabled && query.isPending,
    isError: query.isError,
    retry: () => void query.refetch(),
  };
}

/** The server's plan as an editor copy, rebuilt only when the data changes. */
function useServerDoc(server: StagePlanDto | undefined, scope: FormScope) {
  const [cache, setCache] = useState<{
    source: unknown;
    scope: FormScope;
    doc: StagePlanDoc;
  } | null>(null);
  if (server && (cache?.source !== server || cache.scope !== scope)) {
    const doc = toStagePlanDoc(server);
    setCache({ source: server, scope, doc });
    return doc;
  }
  return cache?.scope === scope ? cache.doc : null;
}
