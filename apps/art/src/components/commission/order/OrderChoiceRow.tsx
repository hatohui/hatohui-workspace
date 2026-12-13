'use client';

import { Check } from 'lucide-react';
import { cn } from '@hatohui/ui';

export function OrderChoiceRow({
  id,
  type,
  name,
  checked,
  onChange,
  label,
  price,
  note,
}: {
  id?: string;
  type: 'radio' | 'checkbox';
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  price?: string | null;
  note?: string;
}) {
  return (
    <label
      className={cn(
        'flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 py-2.5 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
        checked
          ? 'border-primary bg-tint-coral'
          : 'border-control bg-field hover:bg-sunken',
      )}
    >
      <input
        id={id}
        type={type}
        name={name}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          'flex size-5 shrink-0 items-center justify-center border-[1.5px]',
          type === 'radio' ? 'rounded-full' : 'rounded-[5px]',
          checked
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-control bg-field',
        )}
      >
        {checked &&
          (type === 'radio' ? (
            <span className="size-2 rounded-full bg-primary-foreground" />
          ) : (
            <Check className="size-3.5" strokeWidth={3} />
          ))}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'block text-[15px]',
            checked && 'font-semibold text-foreground',
          )}
        >
          {label}
        </span>
        {note && (
          <span className="mt-0.5 block text-[13px] text-text-2">{note}</span>
        )}
      </span>
      {price && (
        <span className="nums shrink-0 text-[15px] text-text-2">{price}</span>
      )}
    </label>
  );
}
