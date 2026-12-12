'use client';

import { useSyncExternalStore } from 'react';
import { DESKTOP_MEDIA_QUERY } from '@/constants/commission';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DESKTOP_MEDIA_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export function useIsDesktop(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP_MEDIA_QUERY).matches,
    () => null,
  );
}
