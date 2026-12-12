'use client';

import { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn, Popover, PopoverAnchor, PopoverContent } from '@hatohui/ui';
import { POPOVER_CLASS } from '@/constants/ui';
import type { useGalleryAssets } from '@/hooks/useGalleryAssets';
import { useGallerySearch } from '@/hooks/useGallerySearch';

export function GallerySearch({
  gallery,
  className,
}: {
  gallery: ReturnType<typeof useGalleryAssets>;
  className?: string;
}) {
  const { t } = useTranslation('art');
  const search = useGallerySearch(gallery);
  const anchorRef = useRef<HTMLDivElement>(null);

  return (
    <Popover open={search.isOpen} onOpenChange={search.setIsOpen}>
      <PopoverAnchor asChild>
        <div
          ref={anchorRef}
          className={cn(
            'flex h-11 w-full min-w-0 items-center gap-2 rounded-lg border border-control bg-field pl-3 text-[15px] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
            className,
          )}
        >
          <Search className="size-[18px] shrink-0 text-text-2" aria-hidden />
          <input
            role="combobox"
            aria-expanded={search.isOpen}
            aria-autocomplete="list"
            aria-label={t('gallery.searchPlaceholder')}
            value={gallery.query}
            placeholder={t('gallery.searchPlaceholder')}
            onChange={(event) => search.changeQuery(event.target.value)}
            onFocus={() => search.setIsOpen(true)}
            onKeyDown={search.onKeyDown}
            className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-text-2"
          />
          {gallery.query && (
            <button
              type="button"
              aria-label={t('gallery.clearSearch')}
              onClick={() => gallery.setQuery('')}
              className="mr-1 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-2 hover:bg-sunken hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
      </PopoverAnchor>
      <PopoverContent
        role="listbox"
        align="start"
        className={cn(POPOVER_CLASS, 'w-(--radix-popover-trigger-width)')}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (
            event.target instanceof Node &&
            anchorRef.current?.contains(event.target)
          ) {
            event.preventDefault();
          }
        }}
      >
        {search.suggestions.map((suggestion, index) => (
          <button
            key={suggestion.name}
            type="button"
            role="option"
            aria-selected={index === search.highlighted}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => search.setHighlighted(index)}
            onClick={() => search.pick(suggestion.name)}
            className={cn(
              'flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[15px]',
              index === search.highlighted && 'bg-sunken',
            )}
          >
            <span className={cn(suggestion.accent && 'text-accent-foreground')}>
              {suggestion.name}
            </span>
            <span className="nums text-[13px] text-text-2">
              {suggestion.hint}
            </span>
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
