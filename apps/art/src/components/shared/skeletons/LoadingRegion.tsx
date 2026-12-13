'use client';

import type { ReactNode } from 'react';
import { useTranslation } from '@hatohui/i18n';

/** Announces loading once to screen readers and hides the placeholder shapes. */
export function LoadingRegion({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation('art');

  return (
    <div role="status" aria-busy className={className}>
      <span className="sr-only">{t('common:loading')}</span>
      <div aria-hidden className="contents">
        {children}
      </div>
    </div>
  );
}
