'use client';

import type { ReactNode } from 'react';
import { cn } from '@hatohui/ui';
import type { useGalleryAssets } from '@/hooks/useGalleryAssets';
import { useGalleryTagLayout } from '@/hooks/useGalleryTagLayout';
import { useGalleryTagPanel } from '@/hooks/useGalleryTagPanel';
import { GalleryTagPanel } from './GalleryTagPanel';
import { GalleryTagSheet } from './GalleryTagSheet';
import { GalleryToolbar } from './GalleryToolbar';

export function GalleryPiecesView({
  gallery,
  tabs,
  ownerActions,
  children,
}: {
  gallery: ReturnType<typeof useGalleryAssets>;
  tabs: ReactNode;
  ownerActions?: ReactNode;
  children: ReactNode;
}) {
  const layout = useGalleryTagLayout();
  const panel = useGalleryTagPanel(gallery);
  const hasPanel = layout.isPanelOpen && !panel.isEmpty;

  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      {tabs}
      <GalleryToolbar
        gallery={gallery}
        tagsButtonClassName={cn(
          panel.isEmpty && 'hidden',
          hasPanel && 'lg:hidden',
        )}
        onShowTags={layout.showTags}
        ownerActions={ownerActions}
      />
      {hasPanel && (
        <GalleryTagPanel
          panel={panel}
          onHide={layout.hidePanel}
          className="hidden lg:sticky lg:top-[84px] lg:flex lg:max-h-[calc(100vh-100px)] lg:self-start"
        />
      )}
      <div className={cn('min-w-0', !hasPanel && 'lg:col-span-2')}>
        {children}
      </div>
      <GalleryTagSheet
        panel={panel}
        total={gallery.total}
        open={layout.isSheetOpen}
        onOpenChange={layout.setIsSheetOpen}
      />
    </div>
  );
}
