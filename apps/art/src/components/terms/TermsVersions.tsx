'use client';

import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import type { TermsVersionSummaryDto } from '@hatohui/models';
import { CARD_CLASS } from '@/constants/ui';
import { useOpeningText } from '@/hooks/useOpeningText';

const BADGE_CLASS =
  'rounded-md px-1.5 py-0.5 text-[12px] leading-none font-semibold';
const COMPARE_CLASS =
  'min-h-11 shrink-0 cursor-pointer rounded-md px-2 text-[15px] font-semibold text-accent-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none';

export type CompareTarget =
  | { kind: 'draft' }
  | {
      kind: 'version';
      id: string;
      number: number;
      previousId: string;
      previousNumber: number;
    };

function isToday(iso: string) {
  return new Date(iso).toDateString() === new Date().toDateString();
}

/** Every published version, the draft on top, each with what it changed. */
export function TermsVersions({
  versions,
  liveId,
  draft,
  onCompare,
  className,
}: {
  versions: TermsVersionSummaryDto[];
  liveId: string | null;
  draft: { number: number; edits: number; canCompare: boolean } | null;
  onCompare: (target: CompareTarget) => void;
  className?: string;
}) {
  const { t } = useTranslation('art');
  const text = useOpeningText();
  if (versions.length === 0 && !draft) return null;

  return (
    <section
      aria-labelledby="terms-versions"
      className={cn(CARD_CLASS, 'p-5', className)}
    >
      <h2 id="terms-versions" className="mb-2 text-[17px] font-semibold">
        {t('app.terms.versions.title')}
      </h2>
      <ul className="divide-y divide-edge">
        {draft && (
          <li className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-[15px] font-medium">
                {t('app.terms.versions.version', { number: draft.number })}
                <span
                  className={cn(
                    BADGE_CLASS,
                    'bg-tint-coral text-tint-coral-foreground',
                  )}
                >
                  {t('app.terms.versions.draft')}
                </span>
              </p>
              <p className="nums text-[13px] text-text-2">
                {draft.canCompare && draft.edits > 0
                  ? t('app.terms.versions.draftEdits', { count: draft.edits })
                  : t('app.terms.versions.notPublished')}
              </p>
            </div>
            {draft.canCompare && (
              <button
                type="button"
                onClick={() => onCompare({ kind: 'draft' })}
                aria-label={t('app.terms.versions.compareLabel', {
                  number: draft.number,
                })}
                className={COMPARE_CLASS}
              >
                {t('app.terms.versions.compare')}
              </button>
            )}
          </li>
        )}
        {versions.map((version, index) => {
          const previous = versions[index + 1];
          const when = isToday(version.publishedAt)
            ? t('app.terms.versions.today')
            : text.day(version.publishedAt);
          return (
            <li key={version.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-[15px] font-medium">
                  {t('app.terms.versions.version', { number: version.number })}
                  {version.id === liveId && (
                    <span
                      className={cn(BADGE_CLASS, 'bg-sunken text-foreground')}
                    >
                      {t('app.terms.versions.live')}
                    </span>
                  )}
                </p>
                <p className="nums text-[13px] text-text-2">
                  {when} ·{' '}
                  {version.orders === 0
                    ? t('app.terms.versions.noOrders')
                    : t('app.terms.versions.orders', { count: version.orders })}
                </p>
              </div>
              {previous && (
                <button
                  type="button"
                  onClick={() =>
                    onCompare({
                      kind: 'version',
                      id: version.id,
                      number: version.number,
                      previousId: previous.id,
                      previousNumber: previous.number,
                    })
                  }
                  aria-label={t('app.terms.versions.compareLabel', {
                    number: version.number,
                  })}
                  className={COMPARE_CLASS}
                >
                  {t('app.terms.versions.compare')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
