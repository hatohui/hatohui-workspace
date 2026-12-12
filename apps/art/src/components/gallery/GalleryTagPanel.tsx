'use client';

import { ArrowLeft, Tag } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import type { useGalleryTagPanel } from '@/hooks/useGalleryTagPanel';
import { GalleryTagFind } from './GalleryTagFind';
import { GalleryTagGroups } from './GalleryTagGroups';

export function GalleryTagPanel({
  panel,
  onHide,
  className,
}: {
  panel: ReturnType<typeof useGalleryTagPanel>;
  onHide: () => void;
  className?: string;
}) {
  const { t } = useTranslation('art');

  return (
    <aside
      aria-label={t('gallery.tagPanel.title')}
      className={cn(CARD_CLASS, 'flex flex-col gap-4 p-4', className)}
    >
      <div className="flex items-center justify-between">
        <Tag className="size-5 text-foreground" aria-hidden />
        <button
          type="button"
          aria-label={t('gallery.tagPanel.hide')}
          title={t('gallery.tagPanel.hide')}
          onClick={onHide}
          className="-mr-2 flex size-11 cursor-pointer items-center justify-center rounded-lg text-foreground hover:bg-sunken focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ArrowLeft className="size-[18px]" aria-hidden />
        </button>
      </div>
      <GalleryTagFind value={panel.find} onChange={panel.setFind} />
      <div className="-mr-2 min-h-0 flex-1 overflow-y-auto pr-2">
        <GalleryTagGroups panel={panel} />
      </div>
    </aside>
  );
}
