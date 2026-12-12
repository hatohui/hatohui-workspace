'use client';

import { useState } from 'react';

type SiteMenuView = 'main' | 'language';

export function useSiteMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<SiteMenuView>('main');

  return {
    isOpen,
    view,
    onOpenChange: (open: boolean) => {
      setIsOpen(open);
      if (!open) setView('main');
    },
    close: () => {
      setIsOpen(false);
      setView('main');
    },
    showLanguage: () => setView('language'),
    showMain: () => setView('main'),
  };
}
