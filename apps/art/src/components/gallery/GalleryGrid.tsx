'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import { useAuth } from '@hatohui/libs';
import { type AssetDto } from '@hatohui/models';
import {
  useGalleryAssets,
  type GalleryInitialData,
} from '@/hooks/useGalleryAssets';
import { GalleryHidePrivateToggle } from './GalleryHidePrivateToggle';
import { GalleryPiecesView } from './GalleryPiecesView';
import { GalleryResults } from './GalleryResults';
import { GalleryMosaic } from './GalleryMosaic';
import { UploadDialog } from './UploadDialog';
import { GalleryOwnerActions } from './GalleryOwnerActions';
import { GallerySelectionBar } from './GallerySelectionBar';
import { GalleryDeleteConfirm } from './GalleryDeleteConfirm';
import { AssetEditDialog } from './AssetEditDialog';
import { useGallerySelection } from '@/hooks/useGallerySelection';
import { GallerySectionTabs, type GallerySection } from './GallerySectionTabs';
import { ProjectsSection } from '@/components/projects/ProjectsSection';
import { AddToProjectDialog } from '@/components/projects/AddToProjectDialog';
import { useImageViewer } from '@/hooks/useImageViewer';
import { ImageViewer } from '@/components/shared/ImageViewer';

export function GalleryGrid({
  artistId,
  initialData,
  galleryBasePath,
  projectBasePath,
  initialSection = 'assets',
  initialTags,
}: {
  artistId?: string;
  initialData: GalleryInitialData;
  galleryBasePath: string;
  projectBasePath: string;
  initialSection?: GallerySection;
  initialTags?: string[];
}) {
  const { t } = useTranslation('art');
  const { user } = useAuth();
  const gallery = useGalleryAssets(artistId, initialData, initialTags);
  const selection = useGallerySelection(gallery.items);
  const viewer = useImageViewer();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [projectTarget, setProjectTarget] = useState<AssetDto | null>(null);
  const [editTarget, setEditTarget] = useState<AssetDto | null>(null);
  const [section, setSection] = useState<GallerySection>(initialSection);
  const isOwner = artistId ? user?.id === artistId : (user?.isAdmin ?? false);

  const tabs = (
    <GallerySectionTabs
      active={section}
      onChange={setSection}
      groupLabel={t('gallery.sectionLabel')}
      labels={{
        assets: t('gallery.sectionPieces'),
        projects: t('projects.title'),
      }}
    />
  );

  return (
    <div>
      <h1 className="sr-only">{t('gallery.title')}</h1>
      {section === 'projects' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          {tabs}
          <div className="lg:col-span-2">
            <ProjectsSection
              artistId={artistId}
              basePath={projectBasePath}
              showPrivate={isOwner}
            />
          </div>
        </div>
      ) : (
        <GalleryPiecesView
          gallery={gallery}
          tabs={tabs}
          ownerActions={
            isOwner && (
              <>
                <GalleryHidePrivateToggle
                  hidePrivate={gallery.hidePrivate}
                  onChange={gallery.setHidePrivate}
                />
                <GalleryOwnerActions
                  canSelect={gallery.items.length > 0}
                  isSelecting={selection.isSelecting}
                  onSelect={selection.start}
                  onUpload={() => setIsUploadOpen(true)}
                />
              </>
            )
          }
        >
          <GalleryResults
            gallery={gallery}
            isOwner={isOwner}
            onUpload={() => setIsUploadOpen(true)}
          >
            <GalleryMosaic
              items={gallery.items}
              itemsKey={gallery.itemsKey}
              isOwner={isOwner}
              selection={selection}
              onAddToProject={setProjectTarget}
              onEdit={setEditTarget}
              onView={(asset) =>
                viewer.openAssets(
                  gallery.items,
                  gallery.items.indexOf(asset),
                  (item) => `${galleryBasePath}/${item.id}`,
                )
              }
            />
          </GalleryResults>
          {selection.isSelecting && (
            <GallerySelectionBar selection={selection} />
          )}
        </GalleryPiecesView>
      )}

      <GalleryDeleteConfirm selection={selection} />
      <AssetEditDialog asset={editTarget} onClose={() => setEditTarget(null)} />
      <ImageViewer
        src={viewer.src}
        alt={viewer.caption.title ?? t('gallery.title')}
        caption={viewer.caption}
        originalUrl={viewer.originalUrl}
        detailsUrl={viewer.detailsUrl}
        onPrevious={viewer.previous ?? undefined}
        onNext={viewer.next ?? undefined}
        onClose={viewer.close}
      />
      <UploadDialog open={isUploadOpen} onOpenChange={setIsUploadOpen} />
      <AddToProjectDialog
        asset={projectTarget}
        onClose={() => setProjectTarget(null)}
      />
    </div>
  );
}
