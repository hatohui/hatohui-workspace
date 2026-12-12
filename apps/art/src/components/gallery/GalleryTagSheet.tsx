'use client';

import { Tag } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Button,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  cn,
} from '@hatohui/ui';
import { PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import type { useGalleryTagPanel } from '@/hooks/useGalleryTagPanel';
import { GalleryTagFind } from './GalleryTagFind';
import { GalleryTagGroups } from './GalleryTagGroups';

export function GalleryTagSheet({
  panel,
  total,
  open,
  onOpenChange,
}: {
  panel: ReturnType<typeof useGalleryTagPanel>;
  total: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('art');

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        closeLabel={t('gallery.tagPanel.close')}
        className="border-0 bg-surface"
        aria-describedby={undefined}
      >
        <SheetHeader className="flex-row items-center justify-between border-0 px-4 pt-5 pb-2">
          <SheetTitle className="flex items-center gap-2 font-sans text-[15px] font-semibold">
            <Tag className="size-5" aria-hidden />
            <span className="sr-only">{t('gallery.tagPanel.title')}</span>
          </SheetTitle>
          {panel.picked.length > 0 && (
            <Button
              variant="ghost"
              className="mr-8 h-11 px-3 text-[15px] font-semibold hover:bg-sunken"
              onClick={panel.clear}
            >
              {t('gallery.tagPanel.clear')}
            </Button>
          )}
        </SheetHeader>
        <SheetBody className="space-y-4 px-4 pt-2">
          <GalleryTagFind value={panel.find} onChange={panel.setFind} />
          <GalleryTagGroups panel={panel} showClear={false} />
        </SheetBody>
        <SheetFooter className="border-edge px-4 pb-6">
          <Button
            className={cn(PRIMARY_BUTTON_CLASS, 'h-12 w-full')}
            onClick={() => onOpenChange(false)}
          >
            {t('gallery.tagPanel.showResults', { count: total })}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
