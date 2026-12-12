'use client';

import { X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';

export function GalleryTagChip({
  name,
  count,
  isPicked = false,
  onToggle,
}: {
  name: string;
  count: number;
  isPicked?: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation('art');

  return (
    <button
      type="button"
      aria-pressed={isPicked}
      aria-label={
        isPicked
          ? t('gallery.tagPanel.remove', { tag: name })
          : t('gallery.tagPanel.tagCount', { tag: name, count })
      }
      onClick={onToggle}
      className={cn(
        'inline-flex h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[13px] transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
        isPicked
          ? 'border-primary bg-tint-coral font-semibold text-accent-foreground'
          : 'border-edge bg-field text-foreground hover:border-control',
      )}
    >
      <span className="truncate">{name}</span>
      {count > 0 && (
        <span
          className={cn(
            'nums text-xs',
            isPicked ? 'text-accent-foreground' : 'text-text-2',
          )}
        >
          {count}
        </span>
      )}
      {isPicked && <X className="size-3.5 shrink-0" aria-hidden />}
    </button>
  );
}
