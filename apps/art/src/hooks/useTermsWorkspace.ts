'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getMyTermsQueryKey,
  getMyTermsScopesQueryKey,
  usePublishTerms,
  useSaveTermsDraft,
  type TermsEditorDto,
} from '@hatohui/models';
import {
  TERMS_SAVE_DEBOUNCE_MS,
  countEdits,
  fromDto,
  sectionProblems,
  toDto,
  type TermsSection,
} from '@/lib/terms';

export type TermsSaveStatus = 'saved' | 'saving' | 'error';

const scopeParams = (scope: string | null) =>
  scope ? { commissionTypeId: scope } : {};

/**
 * One set of terms being edited: edits save themselves after a pause, and
 * go live as a new version only when the artist publishes.
 */
export function useTermsWorkspace(
  scope: string | null,
  initial: TermsEditorDto,
) {
  const queryClient = useQueryClient();
  const { mutateAsync: save } = useSaveTermsDraft();
  const { mutateAsync: publish, isPending: isPublishing } = usePublishTerms();
  const [server, setServer] = useState(initial);
  const [sections, setSections] = useState<TermsSection[] | null>(() => {
    const start = initial.draft?.sections ?? initial.live?.sections;
    return start ? fromDto(start) : null;
  });
  const current = useRef(sections);
  const [status, setStatus] = useState<TermsSaveStatus>('saved');
  const pending = useRef<TermsSection[] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef<Promise<boolean> | null>(null);

  const refreshLists = useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: getMyTermsScopesQueryKey(),
        }),
        queryClient.invalidateQueries({
          queryKey: getMyTermsQueryKey(scopeParams(scope)),
          refetchType: 'none',
        }),
      ]),
    [queryClient, scope],
  );

  const writeNow = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next = pending.current;
    if (!next) return saving.current ?? true;
    pending.current = null;
    setStatus('saving');
    const run = save({
      params: scopeParams(scope),
      data: { sections: toDto(next) },
    })
      .then((response) => {
        setServer(response.data);
        if (!pending.current) setStatus('saved');
        void refreshLists();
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
  }, [save, scope, refreshLists]);

  const update = useCallback(
    (recipe: (current: TermsSection[]) => TermsSection[]) => {
      const next = recipe(current.current ?? []);
      current.current = next;
      pending.current = next;
      setSections(next);
      setStatus('saving');
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        void writeNow();
      }, TERMS_SAVE_DEBOUNCE_MS);
    },
    [writeNow],
  );

  // Leaving with unsaved edits asks the browser to warn first.
  useEffect(() => {
    if (status === 'saved') return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [status]);

  // Switching to other terms saves what is left of these.
  useEffect(
    () => () => {
      void writeNow();
    },
    [writeNow],
  );

  const live = useMemo(
    () => (server.live ? fromDto(server.live.sections) : null),
    [server.live],
  );
  const problems = useMemo(() => sectionProblems(sections ?? []), [sections]);
  const hasChanges =
    sections !== null &&
    (live
      ? JSON.stringify(toDto(live)) !== JSON.stringify(toDto(sections))
      : sections.length > 0);
  const latest = server.versions[0]?.number ?? 0;
  const nextNumber = server.draft?.number ?? latest + 1;

  const publishNow = async (): Promise<'published' | 'failed'> => {
    const saved = await writeNow();
    if (!saved) return 'failed';
    try {
      const response = await publish({ params: scopeParams(scope) });
      setServer(response.data);
      void refreshLists();
      return 'published';
    } catch {
      return 'failed';
    }
  };

  return {
    sections,
    update,
    status,
    retrySave: () => {
      void writeNow();
    },
    server,
    live,
    problems,
    hasChanges,
    nextNumber,
    edits: sections ? countEdits(live, sections) : 0,
    publishNow,
    isPublishing,
  };
}

export type TermsWorkspace = ReturnType<typeof useTermsWorkspace>;
