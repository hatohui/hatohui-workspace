'use client';

import { useEffect, useState } from 'react';

export function useResendCountdown(seconds: number) {
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (left <= 0) return;
    const timer = window.setTimeout(() => setLeft(left - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [left]);

  const minutes = Math.floor(left / 60);
  const rest = String(left % 60).padStart(2, '0');

  return {
    isWaiting: left > 0,
    label: `${minutes}:${rest}`,
    start: () => setLeft(seconds),
  };
}
