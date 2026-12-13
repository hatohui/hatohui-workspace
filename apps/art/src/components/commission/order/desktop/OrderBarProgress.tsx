'use client';

import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import type { useCommissionSteps } from '@/hooks/useCommissionSteps';

/** Step name, "Step 2 of 4" and a segment bar. Stacked, the bar fills the width. */
export function OrderBarProgress({
  steps,
  stacked = false,
}: {
  steps: ReturnType<typeof useCommissionSteps>;
  stacked?: boolean;
}) {
  const { t } = useTranslation('art');

  return (
    <div
      className={cn(
        'flex min-w-0',
        stacked ? 'flex-col gap-2' : 'items-center gap-3',
      )}
      aria-live="polite"
    >
      <p className="nums min-w-0 shrink-0 truncate text-[15px]">
        <span className="font-semibold">
          {t(`commission.order.steps.${steps.step}`)}
        </span>{' '}
        <span className="text-text-2">
          {t('commission.order.steps.count', {
            current: steps.index + 1,
            total: steps.count,
          })}
        </span>
      </p>
      <div aria-hidden className={cn('flex gap-1.5', stacked && 'w-full')}>
        {Array.from({ length: steps.count }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-[3px] rounded-full',
              stacked ? 'flex-1' : 'w-14',
              index <= steps.index ? 'bg-primary' : 'bg-meter-off',
            )}
          />
        ))}
      </div>
    </div>
  );
}
