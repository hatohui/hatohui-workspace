'use client';

import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Popover, PopoverContent, PopoverTrigger, cn } from '@hatohui/ui';
import { POPOVER_CLASS } from '@/constants/ui';

export interface TermsScopeOption {
  id: string | null;
  label: string;
  detail: string;
}

/** Which terms are being edited: all types, or one type with its own. */
export function TermsScopePicker({
  options,
  value,
  onChange,
}: {
  options: TermsScopeOption[];
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const { t } = useTranslation('art');
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.id === value);

  return (
    <div className="flex items-center gap-2">
      <span id="terms-for" className="text-[15px] text-text-2">
        {t('app.terms.for')}
      </span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-labelledby="terms-for terms-for-value"
            className="flex h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-control bg-field px-3.5 text-[15px] font-semibold focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:min-w-60"
          >
            <span id="terms-for-value" className="flex-1 truncate text-left">
              {current?.label}
            </span>
            <ChevronDown aria-hidden className="size-4 shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className={cn(POPOVER_CLASS, 'w-[min(22rem,calc(100vw-2rem))]')}
        >
          <ul role="listbox" aria-label={t('app.terms.for')}>
            {options.map((option) => {
              const selected = option.id === value;
              return (
                <li key={option.id ?? 'all'}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(option.id);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                      selected ? 'bg-sunken' : 'hover:bg-sunken',
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">
                        {option.label}
                      </span>
                      <span className="block text-[13px] text-text-2">
                        {option.detail}
                      </span>
                    </span>
                    {selected && (
                      <Check
                        aria-hidden
                        className="size-4 text-accent-foreground"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  );
}
