'use client';

import { useTranslation } from '@hatohui/i18n';
import type { StageIdeaDto } from '@hatohui/models';
import { Button, Skeleton, cn } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';

/** An AI idea shown in place; it changes nothing until it's added. */
export function StageIdeaRow({
  idea,
  canAdd,
  onAdd,
  onDismiss,
}: {
  idea: StageIdeaDto;
  canAdd: boolean;
  onAdd: () => void;
  onDismiss: () => void;
}) {
  const { t } = useTranslation('art');
  const titleId = `stage-idea-${idea.id}`;
  return (
    <li
      aria-labelledby={titleId}
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-dashed border-primary bg-tint-coral px-4 py-3"
    >
      <span
        aria-hidden
        className="size-6 shrink-0 rounded-full border-[1.5px] border-dashed border-primary"
      />
      <div className="min-w-0 flex-1 basis-48">
        <p id={titleId} className="text-[15px] font-semibold">
          <span className="sr-only">{t('app.orderForms.stages.ai.idea')} </span>
          {idea.label}
        </p>
        <p className="text-[13px] text-text-2">{idea.reason}</p>
      </div>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          onClick={onDismiss}
          className={cn(QUIET_BUTTON_CLASS, 'text-foreground')}
        >
          {t('app.orderForms.stages.ai.dismiss')}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!canAdd}
          onClick={onAdd}
          className={OUTLINE_BUTTON_CLASS}
        >
          {t('app.orderForms.stages.ai.add')}
        </Button>
      </div>
    </li>
  );
}

/** Where ideas will appear while they load; the list stays usable. */
export function StageIdeaPlaceholder() {
  return (
    <li aria-hidden className="flex items-center gap-3 rounded-xl px-4 py-4">
      <Skeleton className="size-6 rounded-full" />
      <Skeleton className="h-3 w-40 rounded-full" />
    </li>
  );
}
