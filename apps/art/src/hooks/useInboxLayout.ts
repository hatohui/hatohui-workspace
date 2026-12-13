'use client';

import { useSyncExternalStore } from 'react';
import {
  INBOX_LAYOUT_STORAGE_KEY,
  type InboxLayout,
} from '@/lib/requests-inbox';

const listeners = new Set<() => void>();

function read(): InboxLayout {
  try {
    return window.localStorage.getItem(INBOX_LAYOUT_STORAGE_KEY) === 'table'
      ? 'table'
      : 'cards';
  } catch {
    return 'cards';
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/// Cards or table, kept on this device.
export function useInboxLayout() {
  const layout = useSyncExternalStore(subscribe, read, () => 'cards' as const);
  const setLayout = (value: InboxLayout) => {
    try {
      window.localStorage.setItem(INBOX_LAYOUT_STORAGE_KEY, value);
    } catch {
      // Private mode: the choice lasts until the page closes.
    }
    listeners.forEach((listener) => listener());
  };
  return [layout, setLayout] as const;
}
