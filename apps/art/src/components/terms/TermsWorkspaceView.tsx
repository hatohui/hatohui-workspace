'use client';

import { useState, type ReactNode } from 'react';
import { CircleAlert, Eye, Pencil, Plus, RotateCw, Send } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useAuth } from '@hatohui/libs';
import { Button, cn, useToast } from '@hatohui/ui';
import type { TermsEditorDto } from '@hatohui/models';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import { useTermsWorkspace } from '@/hooks/useTermsWorkspace';
import { TERMS_LIMITS, newSectionId, type TermsSection } from '@/lib/terms';
import { OrderFormSegmented } from '../order-forms/OrderFormSegmented';
import { TermsCompareDialog } from './TermsCompareDialog';
import { TermsSections } from './TermsDocument';
import { TermsPublishDialog } from './TermsPublishDialog';
import { TermsSectionList } from './TermsSectionList';
import { TermsStarter } from './TermsStarter';
import { TermsVersions, type CompareTarget } from './TermsVersions';

type Mode = 'edit' | 'preview';

const ALERT_CLASS =
  'flex flex-wrap items-center gap-3 rounded-xl bg-tint-coral px-4 py-3 text-[15px] text-tint-coral-foreground';

/** Editing one set of terms: sections, preview, versions and publishing. */
export function TermsWorkspaceView({
  scope,
  initial,
  picker,
  typeName,
  fallback,
}: {
  scope: string | null;
  initial: TermsEditorDto;
  picker: ReactNode;
  /** Set when editing one type's terms */
  typeName: string | null;
  /** The all-types sections, to start a type's own terms from */
  fallback: TermsSection[] | null;
}) {
  const { t } = useTranslation('art');
  const { user } = useAuth();
  const toast = useToast();
  const work = useTermsWorkspace(scope, initial);
  const [mode, setMode] = useState<Mode>('edit');
  const [openIds, setOpenIds] = useState<Set<string>>(() => {
    const start = initial.draft?.sections ?? initial.live?.sections ?? [];
    return new Set(
      start
        .filter((section) => section.enabled)
        .slice(0, 2)
        .map((section) => section.id),
    );
  });
  const [showProblems, setShowProblems] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [compare, setCompare] = useState<CompareTarget | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishFailed, setPublishFailed] = useState(false);

  const { sections, server, live } = work;
  const liveSummary = server.versions.find((v) => v.id === server.live?.id);
  const liveIds = new Set((live ?? []).map((section) => section.id));

  const start = (next: TermsSection[]) => {
    work.update(() => next);
    setOpenIds(
      new Set(
        next
          .filter((section) => section.enabled)
          .slice(0, 2)
          .map((section) => section.id),
      ),
    );
  };

  const addSection = () => {
    const id = newSectionId();
    work.update((current) => [
      ...current,
      { id, title: '', body: { type: 'doc', content: [] }, enabled: true },
    ]);
    setOpenIds((current) => new Set(current).add(id));
    setFocusId(id);
    setMode('edit');
  };

  const askToPublish = () => {
    setPublishFailed(false);
    if (work.problems.size > 0) {
      const ids = [...work.problems.keys()];
      setShowProblems(true);
      setMode('edit');
      setOpenIds((current) => new Set([...current, ...ids]));
      document
        .getElementById(`terms-section-${ids[0]}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setPublishOpen(true);
  };

  const confirmPublish = async () => {
    const number = work.nextNumber;
    const result = await work.publishNow();
    setPublishOpen(false);
    if (result === 'published') {
      setShowProblems(false);
      toast.success(t('app.terms.published', { number }));
    } else {
      setPublishFailed(true);
    }
  };

  const header = (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="space-y-3">
        <h1 className="font-serif text-[32px] leading-tight sm:text-[38px]">
          {t('app.terms.title')}
        </h1>
        {picker}
      </div>
      {sections && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <OrderFormSegmented
            label={t('app.terms.mode')}
            value={mode}
            onChange={setMode}
            className="self-start"
            options={[
              {
                value: 'edit',
                label: (
                  <span className="flex items-center gap-1.5">
                    <Pencil aria-hidden className="size-4" />
                    {t('app.terms.edit')}
                  </span>
                ),
              },
              {
                value: 'preview',
                label: (
                  <span className="flex items-center gap-1.5">
                    <Eye aria-hidden className="size-4" />
                    {t('app.terms.preview')}
                  </span>
                ),
              },
            ]}
          />
          <Button
            type="button"
            disabled={!work.hasChanges || work.isPublishing}
            onClick={askToPublish}
            className={cn(PRIMARY_BUTTON_CLASS, 'w-full sm:w-auto')}
          >
            <Send aria-hidden />
            {work.hasChanges
              ? t('app.terms.publishVersion', { number: work.nextNumber })
              : t('app.terms.nothingToPublish')}
          </Button>
        </div>
      )}
    </div>
  );

  if (!sections) {
    const canCopy = scope !== null && fallback !== null;
    return (
      <div className="space-y-6">
        {header}
        {canCopy ? (
          <section className={cn(CARD_CLASS, 'max-w-xl space-y-4 p-5 sm:p-6')}>
            <div className="space-y-1">
              <h2 className="text-[20px] font-semibold">
                {t('app.terms.usesAll.title', { type: typeName })}
              </h2>
              <p className="text-[15px] text-text-2">
                {t('app.terms.usesAll.body', { type: typeName })}
              </p>
            </div>
            <Button
              type="button"
              onClick={() =>
                start(
                  fallback.map((section) => ({
                    ...section,
                    id: newSectionId(),
                  })),
                )
              }
              className={PRIMARY_BUTTON_CLASS}
            >
              <Plus aria-hidden />
              {t('app.terms.usesAll.own', { type: typeName })}
            </Button>
          </section>
        ) : (
          <TermsStarter onStart={start} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      {work.status === 'error' && (
        <p role="alert" className={ALERT_CLASS}>
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          <span className="flex-1">{t('app.terms.saveFailed')}</span>
          <Button
            type="button"
            variant="outline"
            onClick={work.retrySave}
            className={OUTLINE_BUTTON_CLASS}
          >
            <RotateCw aria-hidden />
            {t('app.terms.tryAgain')}
          </Button>
        </p>
      )}
      {publishFailed && (
        <p role="alert" className={ALERT_CLASS}>
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          <span className="flex-1">{t('app.terms.publishFailed')}</span>
          <Button
            type="button"
            variant="outline"
            disabled={work.isPublishing}
            onClick={() => void confirmPublish()}
            className={OUTLINE_BUTTON_CLASS}
          >
            <RotateCw aria-hidden />
            {t('app.terms.tryAgain')}
          </Button>
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-4">
          {mode === 'edit' ? (
            <>
              <TermsSectionList
                sections={sections}
                openIds={openIds}
                problems={work.problems}
                showProblems={showProblems}
                liveIds={liveIds}
                focusId={focusId}
                onToggleOpen={(id) =>
                  setOpenIds((current) => {
                    const next = new Set(current);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  })
                }
                onChange={(id, patch) =>
                  work.update((current) =>
                    current.map((section) =>
                      section.id === id ? { ...section, ...patch } : section,
                    ),
                  )
                }
                onRemove={(id) =>
                  work.update((current) =>
                    current.filter((section) => section.id !== id),
                  )
                }
                onReorder={(next) => work.update(() => next)}
              />
              {sections.length < TERMS_LIMITS.sections && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={addSection}
                  className={cn(OUTLINE_BUTTON_CLASS, 'w-full sm:w-auto')}
                >
                  <Plus aria-hidden />
                  {t('app.terms.addSection')}
                </Button>
              )}
            </>
          ) : (
            <article className={cn(CARD_CLASS, 'space-y-5 p-5 sm:p-7')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-[26px] leading-tight">
                  {t('app.terms.previewTitle', { name: user?.name ?? '' })}
                </h2>
                <span className="rounded-md bg-tint-coral px-2 py-1 text-[12px] font-semibold text-tint-coral-foreground">
                  {work.hasChanges
                    ? t('app.terms.previewDraft', { number: work.nextNumber })
                    : t('app.terms.previewLive', {
                        number: server.live?.number ?? work.nextNumber,
                      })}
                </span>
              </div>
              {sections.some((section) => section.enabled) ? (
                <TermsSections sections={sections} />
              ) : (
                <p className="text-[15px] text-text-2">
                  {t('app.terms.previewEmpty')}
                </p>
              )}
            </article>
          )}
        </div>

        <TermsVersions
          versions={server.versions}
          liveId={server.live?.id ?? null}
          draft={
            work.hasChanges
              ? {
                  number: work.nextNumber,
                  edits: work.edits,
                  canCompare: live !== null,
                }
              : null
          }
          onCompare={setCompare}
          className="lg:sticky lg:top-24"
        />
      </div>

      <TermsCompareDialog
        target={compare}
        draftNumber={work.nextNumber}
        draft={sections}
        live={live}
        liveNumber={server.live?.number ?? null}
        onClose={() => setCompare(null)}
      />
      <TermsPublishDialog
        open={publishOpen}
        number={work.nextNumber}
        live={
          server.live
            ? { number: server.live.number, orders: liveSummary?.orders ?? 0 }
            : null
        }
        isPublishing={work.isPublishing}
        onClose={() => setPublishOpen(false)}
        onPublish={() => void confirmPublish()}
      />
    </div>
  );
}
