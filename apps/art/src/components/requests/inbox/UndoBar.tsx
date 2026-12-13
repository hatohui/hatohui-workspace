'use client';

import { Undo2, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { useUndoBar } from '@/hooks/useUndoBar';

export function UndoBar({ bar }: { bar: ReturnType<typeof useUndoBar> }) {
  const { t } = useTranslation('art');
  const { notice } = bar;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      {notice && (
        <div
          key={notice.key}
          className="pointer-events-auto flex w-full max-w-xl items-center gap-2 rounded-xl bg-night py-2 pr-2 pl-5 text-night-foreground shadow-raised motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
        >
          <div className="min-w-0 flex-1 py-1.5">
            <p className="text-[15px] font-medium">{notice.message}</p>
            {notice.detail && (
              <p className="text-[13px] text-night-muted">{notice.detail}</p>
            )}
          </div>
          {notice.onUndo && (
            <button
              type="button"
              onClick={() => void bar.undo()}
              className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[15px] font-semibold text-night-accent hover:bg-night-foreground/10 focus-visible:ring-[3px] focus-visible:ring-night-accent/50 focus-visible:outline-none"
            >
              <Undo2 className="size-4" aria-hidden />
              {t('app.inbox.undo.undo')}
            </button>
          )}
          <button
            type="button"
            onClick={bar.close}
            aria-label={t('app.inbox.undo.dismiss')}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-night-muted hover:bg-night-foreground/10 hover:text-night-foreground focus-visible:ring-[3px] focus-visible:ring-night-accent/50 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
