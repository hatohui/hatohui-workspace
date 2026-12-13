'use client';

import { ArrowUpDown, LayoutGrid, Rows3, Search, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn,
} from '@hatohui/ui';
import { FIELD_CLASS, MENU_ITEM_CLASS, POPOVER_CLASS } from '@/constants/ui';
import {
  INBOX_SORTS,
  type InboxLayout,
  type InboxSort,
} from '@/lib/requests-inbox';

const LAYOUT_ICONS = { cards: LayoutGrid, table: Rows3 } as const;

export function InboxToolbar({
  query,
  onQueryChange,
  sort,
  onSortChange,
  sorts,
  layout,
  onLayoutChange,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  sort: InboxSort;
  onSortChange: (value: InboxSort) => void;
  /// Custom order is for the pending pile only.
  sorts: readonly InboxSort[];
  layout: InboxLayout | null;
  onLayoutChange: (value: InboxLayout) => void;
}) {
  const { t } = useTranslation('art');

  return (
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1 sm:max-w-md">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-2"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t('app.inbox.search.placeholder')}
          aria-label={t('app.inbox.search.placeholder')}
          className={cn(
            FIELD_CLASS,
            'pr-11 pl-10 [&::-webkit-search-cancel-button]:hidden',
          )}
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label={t('app.inbox.search.clear')}
            className="absolute top-1/2 right-0 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-text-2 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <Select
        value={sort}
        onValueChange={(value) => onSortChange(value as InboxSort)}
      >
        <SelectTrigger
          aria-label={t('app.inbox.sort.label')}
          className={cn(
            FIELD_CLASS,
            'w-11 justify-center px-0 sm:w-60 sm:justify-between sm:px-3 [&>svg:last-child]:hidden sm:[&>svg:last-child]:block',
          )}
        >
          <ArrowUpDown className="size-4 sm:hidden" aria-hidden />
          <span className="hidden sm:inline">
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent className={POPOVER_CLASS} align="end">
          {(sorts.length ? sorts : INBOX_SORTS).map((value) => (
            <SelectItem key={value} value={value} className={MENU_ITEM_CLASS}>
              {t(`app.inbox.sort.${value}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {layout && (
        <div
          role="radiogroup"
          aria-label={t('app.inbox.view.label')}
          className="hidden h-11 items-center gap-0.5 rounded-lg bg-sunken p-1 lg:flex"
        >
          {(['cards', 'table'] as const).map((value) => {
            const Icon = LAYOUT_ICONS[value];
            const active = layout === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={t(`app.inbox.view.${value}`)}
                onClick={() => onLayoutChange(value)}
                className={cn(
                  'flex h-9 w-10 items-center justify-center rounded-md text-text-2 transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                  active
                    ? 'bg-surface text-foreground shadow-card dark:bg-card-hover'
                    : 'hover:text-foreground',
                )}
              >
                <Icon className="size-4" aria-hidden />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
