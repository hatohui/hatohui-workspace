'use client';

import { useId, useState } from 'react';
import { ChevronDown, Search, Tag } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useAuth } from '@hatohui/libs';
import { useGalleryTags } from '@hatohui/models';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  Skeleton,
  cn,
} from '@hatohui/ui';
import { POPOVER_CLASS } from '@/constants/ui';

/** Sentinel for "show no examples", kept apart from any real tag name. */
export const NO_EXAMPLES = Symbol('no-examples');
export type ExampleTagValue = string | typeof NO_EXAMPLES | null;

const ROW_CLASS =
  'flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[15px] hover:bg-sunken focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none';

/** Picks the gallery tag whose pieces show as examples. */
export function ExampleTagPicker({
  value,
  onChange,
  label,
  placeholder,
  noneLabel,
  className,
}: {
  value: ExampleTagValue;
  onChange: (value: string | typeof NO_EXAMPLES) => void;
  /** What the picker is for, read out with its value. */
  label: string;
  /** Shown while nothing is picked. */
  placeholder: string;
  noneLabel: string;
  className?: string;
}) {
  const { t } = useTranslation('art');
  const { user } = useAuth();
  const searchId = useId();
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState('');
  const tags = useGalleryTags(
    { uploadedById: user?.id },
    { query: { enabled: open && Boolean(user) } },
  );
  const needle = find.trim().toLowerCase();
  const all = tags.data?.data ?? [];
  const matches = all
    .filter((tag) => tag.name.toLowerCase().includes(needle))
    .sort(
      (a, b) => b.usageCount - a.usageCount || a.name.localeCompare(b.name),
    );
  const shown = value === NO_EXAMPLES ? noneLabel : (value ?? placeholder);
  const isPlaceholder = value === null;

  const pick = (next: string | typeof NO_EXAMPLES) => {
    onChange(next);
    setOpen(false);
    setFind('');
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setFind('');
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${shown}`}
          className={cn(
            'flex h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-control bg-field px-3 text-[15px] hover:bg-sunken focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none data-[state=open]:border-primary',
            className,
          )}
        >
          <Tag aria-hidden className="size-4 shrink-0 text-text-2" />
          <span
            className={cn(
              'min-w-0 flex-1 truncate text-left',
              isPlaceholder && 'text-text-2',
            )}
          >
            {shown}
          </span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-text-2" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className={cn(POPOVER_CLASS, 'w-72')}>
        <label htmlFor={searchId} className="sr-only">
          {t('app.orderForms.examples.search')}
        </label>
        <div className="flex h-11 items-center gap-2 rounded-lg bg-sunken px-3">
          <Search aria-hidden className="size-4 shrink-0 text-text-2" />
          <input
            id={searchId}
            value={find}
            autoComplete="off"
            placeholder={t('app.orderForms.examples.search')}
            onChange={(event) => setFind(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-text-2"
          />
        </div>
        <div className="mt-1 max-h-64 overflow-y-auto">
          {tags.isPending ? (
            <div className="space-y-2 p-2" aria-busy>
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-5 w-2/3" />
            </div>
          ) : tags.isError ? (
            <button
              type="button"
              onClick={() => void tags.refetch()}
              className={cn(ROW_CLASS, 'text-destructive')}
            >
              {t('app.orderForms.examples.failed')}
            </button>
          ) : matches.length === 0 ? (
            <p className="px-2.5 py-3 text-[14px] text-text-2">
              {all.length === 0
                ? t('app.orderForms.examples.noTags')
                : t('app.orderForms.examples.noMatch')}
            </p>
          ) : (
            <ul>
              {matches.map((tag) => {
                const active = value === tag.name;
                return (
                  <li key={tag.name}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => pick(tag.name)}
                      className={cn(
                        ROW_CLASS,
                        active &&
                          'bg-tint-coral font-semibold text-tint-coral-foreground hover:bg-tint-coral',
                      )}
                    >
                      <Tag aria-hidden className="size-4 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">
                        {tag.name}
                      </span>
                      <span className="nums text-[13px] text-text-2">
                        {tag.usageCount}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="mt-1 border-t border-edge pt-1">
          <button
            type="button"
            aria-pressed={value === NO_EXAMPLES}
            onClick={() => pick(NO_EXAMPLES)}
            className={cn(
              ROW_CLASS,
              'text-text-2',
              value === NO_EXAMPLES && 'font-semibold text-foreground',
            )}
          >
            {noneLabel}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
