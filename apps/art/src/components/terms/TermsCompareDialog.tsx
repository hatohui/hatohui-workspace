'use client';

import { CircleAlert } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Skeleton,
  cn,
} from '@hatohui/ui';
import { useMyTermsVersion } from '@hatohui/models';
import {
  compareSections,
  fromDto,
  type SectionChange,
  type TermsSection,
} from '@/lib/terms';
import type { CompareTarget } from './TermsVersions';

function Changes({
  changes,
  number,
}: {
  changes: SectionChange[];
  number: number;
}) {
  const { t } = useTranslation('art');
  const same = changes.filter((change) => change.kind === 'same');
  const shown = changes.filter((change) => change.kind !== 'same');
  const line = (
    kind: 'same' | 'added' | 'removed',
    text: string,
    key: string,
  ) => (
    <li
      key={key}
      className={cn(
        'rounded-md px-2 py-1 text-[15px]',
        kind === 'added' && 'bg-tint-coral text-foreground',
        kind === 'removed' && 'text-text-2 line-through',
        kind === 'same' && 'text-text-2',
      )}
    >
      {kind === 'added' && (
        <span className="sr-only">{t('app.terms.compare.added')}: </span>
      )}
      {kind === 'removed' && (
        <span className="sr-only">{t('app.terms.compare.removed')}: </span>
      )}
      {text}
    </li>
  );

  return (
    <div className="divide-y divide-edge">
      {shown.length === 0 && (
        <p className="py-3 text-[15px] text-text-2">
          {t('app.terms.compare.noChanges')}
        </p>
      )}
      {shown.map((change, index) => (
        <section key={`${change.title}-${index}`} className="space-y-1 py-3">
          <h3 className="text-[16px] font-semibold">
            {change.title || t('app.terms.untitled')}
          </h3>
          {change.kind === 'edited' &&
            change.from &&
            change.from !== change.title && (
              <p className="text-[14px] text-text-2">
                {t('app.terms.compare.renamed', { from: change.from })}
              </p>
            )}
          {change.kind === 'switchedOff' && (
            <p className="text-[14px] text-text-2">
              {t('app.terms.compare.switchedOff', { number })}
            </p>
          )}
          {change.kind === 'removed' && (
            <p className="text-[14px] text-text-2">
              {t('app.terms.compare.sectionRemoved', { number })}
            </p>
          )}
          {(change.kind === 'added' || change.kind === 'switchedOn') && (
            <>
              <p className="text-[14px] text-text-2">
                {t(
                  change.kind === 'added'
                    ? 'app.terms.compare.sectionAdded'
                    : 'app.terms.compare.switchedOn',
                  { number },
                )}
              </p>
              <ul className="space-y-1">
                {change.lines.map((text, i) => line('added', text, `${i}`))}
              </ul>
            </>
          )}
          {change.kind === 'edited' && (
            <ul className="space-y-1">
              {change.lines.map((item, i) =>
                line(item.kind, item.text, `${i}`),
              )}
            </ul>
          )}
        </section>
      ))}
      {same.length > 0 && (
        <p className="py-3 text-[14px] text-text-2">
          {t('app.terms.compare.same', {
            sections: new Intl.ListFormat(undefined, {
              type: 'conjunction',
            }).format(
              same.map((change) => change.title || t('app.terms.untitled')),
            ),
            count: same.length,
          })}
        </p>
      )}
    </div>
  );
}

function VersionPair({
  target,
}: {
  target: Extract<CompareTarget, { kind: 'version' }>;
}) {
  const { t } = useTranslation('art');
  const newer = useMyTermsVersion(target.id);
  const older = useMyTermsVersion(target.previousId);
  if (newer.isPending || older.isPending) {
    return (
      <div aria-busy className="space-y-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-5 w-40" />
      </div>
    );
  }
  if (newer.isError || older.isError) {
    return (
      <p
        role="alert"
        className="flex items-center gap-2 text-[15px] text-destructive"
      >
        <CircleAlert aria-hidden className="size-4" />
        {t('app.terms.compare.loadError')}
      </p>
    );
  }
  return (
    <Changes
      number={target.number}
      changes={compareSections(
        fromDto(older.data.data.sections),
        fromDto(newer.data.data.sections),
      )}
    />
  );
}

/** What one version changed from the one before it. */
export function TermsCompareDialog({
  target,
  draftNumber,
  draft,
  live,
  liveNumber,
  onClose,
}: {
  target: CompareTarget | null;
  draftNumber: number;
  draft: TermsSection[];
  live: TermsSection[] | null;
  liveNumber: number | null;
  onClose: () => void;
}) {
  const { t } = useTranslation('art');
  const numbers =
    target?.kind === 'version'
      ? { newer: target.number, older: target.previousNumber }
      : { newer: draftNumber, older: liveNumber ?? 0 };

  return (
    <Dialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto bg-surface sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg">
            {t('app.terms.compare.title', numbers)}
          </DialogTitle>
          <DialogDescription className="flex gap-2 text-[13px]">
            <span className="rounded-md bg-tint-coral px-1.5 py-0.5 text-foreground">
              {t('app.terms.compare.added')}
            </span>
            <span className="px-1.5 py-0.5 text-text-2 line-through">
              {t('app.terms.compare.removed')}
            </span>
          </DialogDescription>
        </DialogHeader>
        {target?.kind === 'version' && <VersionPair target={target} />}
        {target?.kind === 'draft' && live && (
          <Changes
            number={draftNumber}
            changes={compareSections(live, draft)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
