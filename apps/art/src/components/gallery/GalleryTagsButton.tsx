'use client';

import { Tag } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';

export function GalleryTagsButton({
  count,
  onClick,
  className,
}: {
  count: number;
  onClick: () => void;
  className?: string;
}) {
  const { t } = useTranslation('art');

  return (
    <button
      type="button"
      aria-label={
        count > 0
          ? t('gallery.tagPanel.open', { count })
          : t('gallery.tagPanel.openNone')
      }
      onClick={onClick}
      className={cn(
        'flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3 transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
        count > 0
          ? 'border-primary bg-tint-coral text-accent-foreground'
          : 'border-control bg-field text-foreground hover:bg-sunken',
        className,
      )}
    >
      <Tag className="size-[18px]" aria-hidden />
      {count > 0 && (
        <span className="nums flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {count}
        </span>
      )}
    </button>
  );
}
