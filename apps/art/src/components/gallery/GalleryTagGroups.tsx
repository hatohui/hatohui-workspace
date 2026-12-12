'use client';

import { useTranslation } from '@hatohui/i18n';
import { Button } from '@hatohui/ui';
import { GALLERY_TAG_SORTS } from '@/constants/gallery';
import type { useGalleryTagPanel } from '@/hooks/useGalleryTagPanel';
import { SortMenu } from '@/components/shared/SortMenu';
import { GalleryTagSection } from './GalleryTagSection';
import { GalleryTagSkeleton } from './GalleryTagSkeleton';

export function GalleryTagGroups({
  panel,
  showClear = true,
}: {
  panel: ReturnType<typeof useGalleryTagPanel>;
  showClear?: boolean;
}) {
  const { t } = useTranslation('art');
  const quietLink =
    'h-8 px-2 text-[13px] font-semibold text-foreground hover:bg-sunken';

  if (panel.isLoading) return <GalleryTagSkeleton />;

  if (panel.isError) {
    return (
      <div className="space-y-2 text-[15px] text-text-2">
        <p role="alert">{t('gallery.tagPanel.loadFailed')}</p>
        <Button variant="ghost" className={quietLink} onClick={panel.retry}>
          {t('gallery.retry')}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <GalleryTagSection
        title={t('gallery.tagPanel.picked')}
        tags={panel.picked}
        isPicked
        onToggle={panel.toggle}
        action={
          showClear && (
            <Button variant="ghost" className={quietLink} onClick={panel.clear}>
              {t('gallery.tagPanel.clear')}
            </Button>
          )
        }
      />
      {panel.hasNoMatches && (
        <p className="px-1 text-[15px] text-text-2">
          {t('gallery.tagPanel.noMatches', { query: panel.find.trim() })}
        </p>
      )}
      <GalleryTagSection
        title={t('gallery.tagPanel.types')}
        tags={panel.types}
        onToggle={panel.toggle}
      />
      <GalleryTagSection
        title={t('gallery.tagPanel.tags')}
        tags={panel.own}
        onToggle={panel.toggle}
        action={
          <SortMenu
            label={t('gallery.tagPanel.sortLabel')}
            value={panel.sort}
            onChange={panel.setSort}
            className="h-8 text-[13px]"
            options={GALLERY_TAG_SORTS.map((value) => ({
              value,
              label: t(`gallery.tagPanel.sort.${value}`),
            }))}
          />
        }
        footer={
          panel.isLong && (
            <Button
              variant="ghost"
              className="-ml-2 h-11 px-2 text-[15px] font-semibold text-accent-foreground hover:bg-tint-coral"
              onClick={panel.toggleShowAll}
            >
              {panel.isShowingAll
                ? t('gallery.tagPanel.showFewer')
                : t('gallery.tagPanel.showAll')}
            </Button>
          )
        }
      />
    </div>
  );
}
