'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn,
} from '@hatohui/ui';
import { MENU_ITEM_CLASS, POPOVER_CLASS } from '@/constants/ui';

export function SortMenu<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as T)}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          'h-11 w-auto gap-1 border-0 bg-transparent px-2 text-sm font-semibold text-foreground shadow-none hover:bg-sunken dark:bg-transparent [&>svg]:opacity-80',
          className,
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" className={cn(POPOVER_CLASS, 'min-w-40')}>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className={MENU_ITEM_CLASS}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
