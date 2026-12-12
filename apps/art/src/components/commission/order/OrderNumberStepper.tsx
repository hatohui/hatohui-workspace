'use client';

import { Minus, Plus } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';

export function OrderNumberStepper({
  id,
  label,
  value,
  min,
  max,
  invalid,
  describedBy,
  onChange,
}: {
  id: string;
  label: string;
  value: number | undefined;
  min?: number;
  max?: number;
  invalid: boolean;
  describedBy?: string;
  onChange: (value: number | undefined) => void;
}) {
  const { t } = useTranslation('art');
  const floor = min ?? 0;
  const current = value ?? floor;
  const clamp = (next: number) =>
    Math.max(floor, max != null ? Math.min(max, next) : next);

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-11"
        aria-label={t('commission.order.less', { label })}
        disabled={value == null || current <= floor}
        onClick={() => onChange(clamp(current - 1))}
      >
        <Minus aria-hidden className="size-4" />
      </Button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value ?? ''}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) =>
          onChange(
            event.target.value === ''
              ? undefined
              : Math.round(Number(event.target.value)),
          )
        }
        className={cn(
          'nums h-11 w-16 rounded-lg border bg-field text-center text-[15px] [appearance:textfield] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-inner-spin-button]:appearance-none',
          invalid ? 'border-destructive' : 'border-control',
        )}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-11"
        aria-label={t('commission.order.more', { label })}
        disabled={max != null && current >= max}
        onClick={() => onChange(clamp(value == null ? floor + 1 : current + 1))}
      >
        <Plus aria-hidden className="size-4" />
      </Button>
    </div>
  );
}
