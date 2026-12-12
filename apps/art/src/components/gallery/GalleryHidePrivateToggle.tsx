'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';

export function GalleryHidePrivateToggle({
  hidePrivate,
  onChange,
}: {
  hidePrivate: boolean;
  onChange: (hidePrivate: boolean) => void;
}) {
  const { t } = useTranslation('art');
  const Icon = hidePrivate ? EyeOff : Eye;

  return (
    <button
      type="button"
      aria-label={t('gallery.hidePrivate')}
      title={t('gallery.hidePrivate')}
      aria-pressed={hidePrivate}
      onClick={() => onChange(!hidePrivate)}
      className={cn(
        'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
        hidePrivate
          ? 'border-primary bg-tint-coral text-accent-foreground'
          : 'border-control bg-field text-foreground hover:bg-sunken',
      )}
    >
      <Icon className="size-[18px]" aria-hidden />
    </button>
  );
}
