'use client';

import Image from 'next/image';
import { Check } from 'lucide-react';
import { cn } from '@hatohui/ui';

export function OrderPictureChoice({
  id,
  type,
  name,
  checked,
  onChange,
  label,
  price,
  imageUrl,
}: {
  id?: string;
  type: 'radio' | 'checkbox';
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  price?: string | null;
  imageUrl: string | null;
}) {
  return (
    <label
      className={cn(
        'relative flex cursor-pointer flex-col overflow-hidden rounded-xl border transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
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
        className="sr-only"
      />
      <span className="relative block aspect-[4/3] bg-sunken">
        {imageUrl && (
          <Image
            src={imageUrl}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 180px, 45vw"
            className="object-cover"
          />
        )}
        {checked && (
          <span
            aria-hidden
            className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground"
          >
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        )}
      </span>
      <span className="flex min-h-11 items-center gap-2 px-3 py-2">
        <span
          className={cn(
            'min-w-0 flex-1 text-[14px] leading-5',
            checked && 'font-semibold',
          )}
        >
          {label}
        </span>
        {price && (
          <span className="nums shrink-0 text-[13px] text-text-2">{price}</span>
        )}
      </span>
    </label>
  );
}
