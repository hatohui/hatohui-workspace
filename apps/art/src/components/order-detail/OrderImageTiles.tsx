'use client';

import { useId } from 'react';
import { Plus, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useObjectUrls } from '@/hooks/useObjectUrls';

/** Picked pictures as tiles, ending in a dashed tile that adds more. */
export function OrderImageTiles({
  files,
  onChange,
  isLocked,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  isLocked: boolean;
}) {
  const { t } = useTranslation('art');
  const inputId = useId();
  const urls = useObjectUrls(files);

  return (
    <ul className="flex flex-wrap gap-3">
      {files.map((file, index) => (
        <li
          key={`${file.name}-${file.lastModified}-${index}`}
          className="relative h-28 w-22 overflow-hidden rounded-lg bg-sunken sm:h-31 sm:w-24"
        >
          {urls[index] && (
            <img
              src={urls[index]}
              alt={file.name}
              className="h-full w-full object-cover"
            />
          )}
          {!isLocked && (
            <button
              type="button"
              aria-label={t('commission.artistOrder.composer.remove', {
                name: file.name,
              })}
              onClick={() => onChange(files.filter((_, i) => i !== index))}
              className="absolute top-1 right-1 flex size-8 cursor-pointer items-center justify-center rounded-full bg-surface/90 text-foreground shadow-sm hover:bg-surface focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </li>
      ))}
      <li>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          multiple
          disabled={isLocked}
          className="peer sr-only"
          onChange={(event) => {
            const added = Array.from(event.target.files ?? []);
            event.target.value = '';
            if (added.length > 0) onChange([...files, ...added]);
          }}
        />
        <label
          htmlFor={inputId}
          className="flex h-28 w-22 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-control text-[13px] text-text-2 transition-colors peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-disabled:cursor-default peer-disabled:opacity-60 hover:bg-sunken sm:h-31 sm:w-24"
        >
          <Plus aria-hidden className="size-5" />
          {t('commission.artistOrder.composer.addImages')}
        </label>
      </li>
    </ul>
  );
}
