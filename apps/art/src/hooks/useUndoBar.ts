'use client';

import { useEffect, useRef, useState } from 'react';
import { INBOX_UNDO_MS } from '@/lib/requests-inbox';

export interface UndoNotice {
  message: string;
  detail?: string;
  /// Missing for a notice that can't be taken back
  onUndo?: () => void | Promise<void>;
}

/// One notice at a time; a new one replaces the last. It closes by itself
/// after the undo window.
export function useUndoBar() {
  const [notice, setNotice] = useState<(UndoNotice & { key: number }) | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => clear, []);

  const close = () => {
    clear();
    setNotice(null);
  };

  return {
    notice,
    show: (next: UndoNotice) => {
      clear();
      setNotice({ ...next, key: Date.now() });
      timer.current = setTimeout(() => setNotice(null), INBOX_UNDO_MS);
    },
    close,
    undo: async () => {
      const action = notice?.onUndo;
      close();
      await action?.();
    },
  };
}
