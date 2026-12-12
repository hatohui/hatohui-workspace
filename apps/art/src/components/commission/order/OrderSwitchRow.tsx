'use client';

import { useId } from 'react';
import { Switch } from '@hatohui/ui';

export function OrderSwitchRow({
  label,
  note,
  checked,
  onChange,
}: {
  label: string;
  note?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();

  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-[15px]">{label}</span>
        {note && (
          <span className="mt-0.5 block text-[13px] text-text-2">{note}</span>
        )}
      </label>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        aria-describedby={undefined}
      />
    </div>
  );
}
