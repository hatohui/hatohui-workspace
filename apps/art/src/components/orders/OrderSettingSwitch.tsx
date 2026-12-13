'use client';

import { Switch, cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';

/** One on/off setting on the client's order. */
export function OrderSettingSwitch({
  id,
  title,
  hint,
  checked,
  disabled,
  onCheckedChange,
}: {
  id: string;
  title: string;
  hint: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <section
      className={cn(CARD_CLASS, 'flex items-center gap-4 px-5 py-5 sm:px-6')}
    >
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer space-y-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-[14px] text-text-2">{hint}</span>
      </label>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </section>
  );
}
