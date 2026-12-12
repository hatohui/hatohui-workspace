'use client';

import { useState } from 'react';
import { GALLERY_TAG_PANEL_QUERY } from '@/constants/gallery';

export function useGalleryTagLayout() {
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  return {
    isPanelOpen,
    isSheetOpen,
    setIsSheetOpen,
    hidePanel: () => setIsPanelOpen(false),
    showTags: () => {
      if (window.matchMedia(GALLERY_TAG_PANEL_QUERY).matches) {
        setIsPanelOpen(true);
      } else {
        setIsSheetOpen(true);
      }
    },
  };
}
