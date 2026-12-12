'use client';

import { Search, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Input, cn } from '@hatohui/ui';
import { FIELD_CLASS } from '@/constants/ui';

export function GalleryTagFind({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation('art');

  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-2"
        aria-hidden
      />
      <Input
        type="search"
        value={value}
        aria-label={t('gallery.tagPanel.find')}
        placeholder={t('gallery.tagPanel.find')}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          FIELD_CLASS,
          'pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden',
        )}
      />
      {value && (
        <button
          type="button"
          aria-label={t('gallery.tagPanel.clearFind')}
          onClick={() => onChange('')}
          className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-text-2 hover:bg-sunken hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
