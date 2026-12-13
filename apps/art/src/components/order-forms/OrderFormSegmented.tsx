'use client';

import { useId, type ReactNode } from 'react';
import { cn } from '@hatohui/ui';

interface Option<T extends string> {
  value: T;
  label: ReactNode;
}

/** A row of choices where one is on, like Edit and Preview. */
export function OrderFormSegmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'inline-flex rounded-lg bg-sunken p-1 text-[15px]',
        className,
      )}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-md px-4 font-medium text-text-2 transition-colors',
            'has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
            value === option.value
              ? 'bg-surface font-semibold text-foreground shadow-card'
              : 'hover:text-foreground',
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
