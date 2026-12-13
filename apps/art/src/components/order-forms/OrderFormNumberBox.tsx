'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@hatohui/ui';

/**
 * A typed number that keeps what the artist is typing ("2.") while handing
 * the parsed value up, and follows outside changes such as undo.
 */
export function OrderFormNumberBox({
  id,
  value,
  parse,
  format,
  onChange,
  label,
  prefix,
  suffix,
  invalid,
  describedBy,
  placeholder,
  disabled,
  className,
}: {
  id?: string;
  value: number | null | undefined;
  parse: (text: string) => number | null;
  format: (value: number | null | undefined) => string;
  onChange: (value: number | null) => void;
  label: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [text, setText] = useState(() => format(value));
  const [shown, setShown] = useState(value);

  // Outside changes such as undo rewrite the box; the artist's own typing doesn't.
  if (value !== shown) {
    setShown(value);
    if (parse(text) !== (value ?? null)) setText(format(value));
  }

  return (
    <div
      className={cn(
        'nums flex h-11 min-w-0 items-center gap-1 rounded-lg border border-control bg-field px-3 text-[15px]',
        'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
        invalid && 'border-destructive',
        disabled && 'opacity-60',
        className,
      )}
    >
      {prefix && <span className="shrink-0 text-text-2">{prefix}</span>}
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder={placeholder}
        disabled={disabled}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onChange(parse(event.target.value));
        }}
        className="w-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-text-3"
      />
      {suffix && <span className="shrink-0 text-text-2">{suffix}</span>}
    </div>
  );
}
