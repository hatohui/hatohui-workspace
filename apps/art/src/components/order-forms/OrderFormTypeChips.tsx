'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import type { FormScope } from '@/hooks/useOrderFormScopes';

const CHIP_CLASS =
  'flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 text-[15px] font-medium transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none';

/** One chip per form: each commission type, plus the default when it is in use. */
export function OrderFormTypeChips({
  types,
  scope,
  showDefault,
  onPick,
}: {
  types: { id: string; label: string }[];
  scope: FormScope;
  showDefault: boolean;
  onPick: (scope: FormScope) => void;
}) {
  const { t } = useTranslation('art');
  const chip = (value: FormScope, label: string) => {
    const active = scope === value;
    return (
      <li key={value ?? 'default'}>
        <button
          type="button"
          aria-pressed={active}
          onClick={() => onPick(value)}
          className={cn(
            CHIP_CLASS,
            active
              ? 'border-primary bg-tint-coral font-semibold text-foreground'
              : 'border-control bg-field text-foreground hover:bg-sunken',
          )}
        >
          {label}
        </button>
      </li>
    );
  };

  return (
    <nav aria-label={t('app.orderForms.forms')}>
      <ul className="flex flex-wrap gap-2">
        {types.map((type) => chip(type.id, type.label))}
        {showDefault && chip(null, t('app.orderForms.defaultForm'))}
        <li>
          <Link
            href="/app/configure?tab=pricing"
            className={cn(
              CHIP_CLASS,
              'border-dashed border-primary/60 text-foreground hover:bg-tint-coral',
            )}
          >
            <Plus aria-hidden className="size-4" />
            {t('app.orderForms.newType')}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
