'use client';

import type {
  DraggableAttributes,
  DraggableSyntheticListeners,
} from '@dnd-kit/core';
import {
  ChevronDown,
  ChevronRight,
  CircleAlert,
  GripVertical,
  Trash2,
} from 'lucide-react';
import type { JSONContent } from '@tiptap/react';
import { useTranslation } from '@hatohui/i18n';
import { Input, RichTextBlock, Switch, cn } from '@hatohui/ui';
import { CARD_CLASS, FIELD_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';
import {
  TERMS_LIMITS,
  type TermsProblem,
  type TermsSection,
} from '@/lib/terms';
import { useRichTextLabels } from './useTermsLabels';

const ICON_BUTTON_CLASS =
  'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-2 transition-colors hover:bg-sunken hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none';

/** One section: its title, text, whether clients see it, and its place. */
export function TermsSectionCard({
  section,
  open,
  problem,
  showProblem,
  removable,
  focusTitle,
  onToggleOpen,
  onChange,
  onRemove,
  dragAttributes,
  dragListeners,
  isDragging,
}: {
  section: TermsSection;
  open: boolean;
  problem: TermsProblem | undefined;
  showProblem: boolean;
  removable: boolean;
  focusTitle: boolean;
  onToggleOpen: () => void;
  onChange: (patch: Partial<TermsSection>) => void;
  onRemove: () => void;
  dragAttributes: DraggableAttributes;
  dragListeners: DraggableSyntheticListeners;
  isDragging: boolean;
}) {
  const { t } = useTranslation('art');
  const labels = useRichTextLabels();
  const base = `terms-${section.id}`;
  const name = section.title.trim() || t('app.terms.untitled');
  const titleProblem = showProblem && problem === 'title';
  const bodyProblem = showProblem && problem === 'body';
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <article
      className={cn(
        CARD_CLASS,
        'p-3 sm:p-5',
        isDragging && 'relative z-10 shadow-raised',
      )}
    >
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          aria-label={t('app.terms.move', { section: name })}
          className={cn(
            ICON_BUTTON_CLASS,
            'w-8 cursor-grab touch-none active:cursor-grabbing',
          )}
          {...dragAttributes}
          {...dragListeners}
        >
          <GripVertical aria-hidden className="size-4" />
        </button>
        <Input
          id={`${base}-title`}
          autoFocus={focusTitle}
          value={section.title}
          maxLength={TERMS_LIMITS.title}
          placeholder={t('app.terms.titlePlaceholder')}
          aria-label={t('app.terms.titleLabel')}
          aria-invalid={titleProblem || undefined}
          aria-describedby={titleProblem ? `${base}-error` : undefined}
          onChange={(event) => onChange({ title: event.target.value })}
          className={cn(
            FIELD_CLASS,
            'min-w-0 flex-1 font-semibold',
            !section.enabled && 'text-text-2',
            titleProblem && 'border-destructive',
          )}
        />
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${base}-body`}
          aria-label={t(open ? 'app.terms.collapse' : 'app.terms.expand', {
            section: name,
          })}
          onClick={onToggleOpen}
          className={ICON_BUTTON_CLASS}
        >
          <Chevron aria-hidden className="size-5" />
        </button>
        <Switch
          checked={section.enabled}
          onCheckedChange={(enabled) => onChange({ enabled })}
          aria-label={t('app.terms.showSection', { section: name })}
          className="shrink-0"
        />
      </div>

      {open && (
        <div id={`${base}-body`} className="mt-4 space-y-3 sm:pl-10">
          <RichTextBlock
            id={`${base}-text`}
            value={section.body}
            onChange={(body: JSONContent) => onChange({ body })}
            label={t('app.terms.bodyLabel', { section: name })}
            labels={labels}
            placeholder={t('app.terms.bodyPlaceholder')}
            invalid={bodyProblem}
            describedBy={bodyProblem ? `${base}-error` : undefined}
            toolbarClassName="bg-sunken"
            contentClassName={cn(
              'bg-field text-foreground',
              bodyProblem ? 'border-destructive' : 'border-control',
              '[&_a]:text-accent-foreground [&_.ProseMirror_p.is-editor-empty:first-child::before]:text-text-2',
            )}
          />
          {removable && (
            <button
              type="button"
              onClick={onRemove}
              className={cn(QUIET_BUTTON_CLASS, 'flex items-center gap-1.5')}
            >
              <Trash2 aria-hidden className="size-4" />
              {t('app.terms.remove')}
            </button>
          )}
        </div>
      )}

      {showProblem && problem && (
        <p
          id={`${base}-error`}
          className="mt-2 flex items-center gap-1.5 text-[14px] text-destructive sm:pl-10"
        >
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {problem === 'title'
            ? t('app.terms.problems.title')
            : t('app.terms.problems.body')}
        </p>
      )}
    </article>
  );
}
