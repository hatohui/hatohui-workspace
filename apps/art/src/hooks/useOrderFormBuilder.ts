'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getMyOrderFormDraftQueryKey,
  getMyOrderFormsQueryKey,
  getPublishedOrderFormQueryKey,
  useMyOrderFormDraft,
  usePublishOrderForm,
  usePublishedOrderForm,
  useSaveOrderFormDraft,
} from '@hatohui/models';
import {
  diffForms,
  findProblems,
  formPrice,
  toBuilderDoc,
  toSaveDto,
  type BuilderDoc,
} from '@/lib/order-form-builder';
import {
  ORDER_FORM_HISTORY_LIMIT,
  ORDER_FORM_SAVE_DEBOUNCE_MS,
} from '@/constants/commission';
import type { FormScope } from './useOrderFormScopes';

export type SaveStatus = 'saved' | 'saving' | 'error' | 'blocked';

interface HistoryEntry {
  doc: BuilderDoc;
  label: string;
  coalesce?: string;
}

const scopeParams = (scope: FormScope) =>
  scope ? { commissionTypeId: scope } : {};

/**
 * One form's working copy: edits stay local, save themselves after a pause,
 * can be undone, and are published on the artist's word.
 */
export function useOrderFormBuilder(
  artistId: string | undefined,
  scope: FormScope,
  enabled: boolean,
  hasPublished: boolean,
) {
  const queryClient = useQueryClient();
  const params = scopeParams(scope);
  const draftQuery = useMyOrderFormDraft(params, {
    query: { enabled, staleTime: Infinity, gcTime: 0 },
  });
  const publishedQuery = usePublishedOrderForm(
    { artistId: artistId ?? '', ...params },
    { query: { enabled: enabled && hasPublished && !!artistId } },
  );
  const { mutateAsync: saveDraft } = useSaveOrderFormDraft();
  const publish = usePublishOrderForm();

  const [doc, setDoc] = useState<BuilderDoc | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [status, setStatus] = useState<SaveStatus>('saved');
  const loadedScope = useRef<FormScope | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<BuilderDoc | null>(null);
  const saving = useRef<Promise<boolean> | null>(null);
  const docRef = useRef<BuilderDoc | null>(null);
  const historyRef = useRef<HistoryEntry[]>([]);

  // A new scope starts from the server's copy; later edits stay local.
  const serverForm = draftQuery.data?.data;
  useEffect(() => {
    if (!enabled || !serverForm || loadedScope.current === scope) return;
    loadedScope.current = scope;
    const loaded = toBuilderDoc(serverForm);
    docRef.current = loaded;
    historyRef.current = [];
    setDoc(loaded);
    setHistory([]);
    setStatus('saved');
  }, [enabled, scope, serverForm]);

  const problems = useMemo(() => (doc ? findProblems(doc) : []), [doc]);
  const price = useMemo(() => (doc ? formPrice(doc) : null), [doc]);
  const published = hasPublished ? (publishedQuery.data?.data ?? null) : null;
  const changes = useMemo(
    () =>
      doc && (published || !hasPublished) ? diffForms(published, doc) : [],
    [doc, published, hasPublished],
  );

  const writeNow = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next = pending.current;
    if (!next) return saving.current ? saving.current : true;
    if (findProblems(next).length > 0) {
      setStatus('blocked');
      return false;
    }
    pending.current = null;
    setStatus('saving');
    const run = saveDraft({ params: scopeParams(scope), data: toSaveDto(next) })
      .then(() => {
        if (!pending.current) setStatus('saved');
        void queryClient.invalidateQueries({
          queryKey: getMyOrderFormsQueryKey(),
        });
        return true;
      })
      .catch(() => {
        pending.current ??= next;
        setStatus('error');
        return false;
      })
      .finally(() => {
        saving.current = null;
      });
    saving.current = run;
    return run;
  }, [saveDraft, queryClient, scope]);

  const schedule = useCallback(
    (next: BuilderDoc) => {
      pending.current = next;
      if (timer.current) clearTimeout(timer.current);
      if (findProblems(next).length > 0) {
        setStatus('blocked');
        return;
      }
      setStatus('saving');
      timer.current = setTimeout(() => {
        void writeNow();
      }, ORDER_FORM_SAVE_DEBOUNCE_MS);
    },
    [writeNow],
  );

  /** Applies an edit; typing in one box counts as one step to undo. */
  const change = useCallback(
    (
      label: string,
      recipe: (current: BuilderDoc) => BuilderDoc,
      coalesce?: string,
    ) => {
      const current = docRef.current;
      if (!current) return;
      const next = recipe(current);
      if (next === current) return;
      docRef.current = next;
      setDoc(next);
      const entries = historyRef.current;
      const last = entries[entries.length - 1];
      if (!coalesce || last?.coalesce !== coalesce) {
        historyRef.current = [
          ...entries.slice(-ORDER_FORM_HISTORY_LIMIT + 1),
          { doc: current, label, coalesce },
        ];
        setHistory(historyRef.current);
      }
      schedule(next);
    },
    [schedule],
  );

  /** Stable, so an Undo in a toast reverses the latest edit, not an old one. */
  const undo = useCallback(() => {
    const entries = historyRef.current;
    const last = entries[entries.length - 1];
    if (!last) return;
    historyRef.current = entries.slice(0, -1);
    setHistory(historyRef.current);
    docRef.current = last.doc;
    setDoc(last.doc);
    schedule(last.doc);
  }, [schedule]);

  // Leaving with unsaved edits asks the browser to warn first.
  const hasUnsaved = status !== 'saved';
  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsaved]);

  // Switching forms saves what is left of the last one.
  useEffect(
    () => () => {
      void writeNow();
    },
    [writeNow],
  );

  const publishNow = async (): Promise<boolean> => {
    const saved = await writeNow();
    if (!saved) return false;
    try {
      await publish.mutateAsync({ params });
    } catch {
      return false;
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getMyOrderFormsQueryKey() }),
      queryClient.invalidateQueries({
        queryKey: getPublishedOrderFormQueryKey({
          artistId: artistId ?? '',
          ...params,
        }),
      }),
    ]);
    return true;
  };

  return {
    doc: enabled ? doc : null,
    isLoading:
      enabled && (draftQuery.isPending || (!doc && !draftQuery.isError)),
    isError: draftQuery.isError,
    retry: () => draftQuery.refetch(),
    status,
    retrySave: () => {
      void writeNow();
    },
    change,
    undo,
    undoLabel: history[history.length - 1]?.label ?? null,
    problems,
    price,
    changes,
    publish: publishNow,
    isPublishing: publish.isPending,
  };
}

/** Starts a type's own form as a copy of what the default form asks now. */
export function useStartTypeForm(artistId: string | undefined) {
  const queryClient = useQueryClient();
  const save = useSaveOrderFormDraft();
  const publishForm = usePublishOrderForm();
  const [isStarting, setIsStarting] = useState(false);
  const base = usePublishedOrderForm(
    { artistId: artistId ?? '' },
    { query: { enabled: !!artistId } },
  );
  const baseDoc = useMemo(
    () => (base.data ? toBuilderDoc(base.data.data) : null),
    [base.data],
  );

  /** Saves the type's first form, and shows it to clients when asked. */
  const start = async (
    commissionTypeId: string,
    doc: BuilderDoc,
    publish: boolean,
  ): Promise<boolean> => {
    if (!artistId) return false;
    setIsStarting(true);
    try {
      await save.mutateAsync({
        params: { commissionTypeId },
        data: toSaveDto(doc),
      });
      if (publish)
        await publishForm.mutateAsync({ params: { commissionTypeId } });
      queryClient.removeQueries({
        queryKey: getMyOrderFormDraftQueryKey({ commissionTypeId }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getMyOrderFormsQueryKey() }),
        queryClient.invalidateQueries({
          queryKey: getPublishedOrderFormQueryKey({
            artistId,
            commissionTypeId,
          }),
        }),
      ]);
      return true;
    } catch {
      return false;
    } finally {
      setIsStarting(false);
    }
  };

  return {
    start,
    isStarting,
    base: baseDoc,
    isBaseLoading: base.isPending,
    isBaseError: base.isError,
    retryBase: () => void base.refetch(),
  };
}
