'use client';

import { Check, Loader2, RefreshCw, TriangleAlert } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button } from '@hatohui/ui';
import type { SaveStatus } from '@/hooks/useOrderFormBuilder';

/** Whether the latest edits are saved, and what is still unpublished. */
export function OrderFormSaveStatus({
  status,
  problemCount,
  changeCount,
  isFirst,
  onRetry,
}: {
  status: SaveStatus;
  problemCount: number;
  changeCount: number;
  isFirst: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation('art');
  const pending = isFirst
    ? t('app.orderForms.status.unpublished')
    : changeCount > 0
      ? t('app.orderForms.status.changes', { count: changeCount })
      : null;

  return (
    <div
      role="status"
      className="flex min-h-11 items-center gap-2 text-[13px] text-text-2"
    >
      {status === 'saving' && (
        <>
          <Loader2
            aria-hidden
            className="size-4 animate-spin motion-reduce:animate-none"
          />
          {t('app.orderForms.status.saving')}
        </>
      )}
      {status === 'saved' && (
        <>
          <Check aria-hidden className="size-4" />
          {pending
            ? `${t('app.orderForms.status.saved')} · ${pending}`
            : t('app.orderForms.status.saved')}
        </>
      )}
      {status === 'blocked' && (
        <span className="flex items-center gap-1.5 text-destructive">
          <TriangleAlert aria-hidden className="size-4" />
          {t('app.orderForms.status.blocked', { count: problemCount })}
        </span>
      )}
      {status === 'error' && (
        <>
          <span className="flex items-center gap-1.5 text-destructive">
            <TriangleAlert aria-hidden className="size-4" />
            {t('app.orderForms.status.error')}
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={onRetry}
            className="h-11 rounded-lg border-control bg-field shadow-none"
          >
            <RefreshCw aria-hidden />
            {t('app.orderForms.retry')}
          </Button>
        </>
      )}
    </div>
  );
}
