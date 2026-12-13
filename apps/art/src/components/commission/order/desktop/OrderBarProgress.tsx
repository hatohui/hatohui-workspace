'use client';

import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import type { useCommissionSteps } from '@/hooks/useCommissionSteps';

export function OrderBarProgress({
  steps,
}: {
  steps: ReturnType<typeof useCommissionSteps>;
}) {
  const { t } = useTranslation('art');

  return (
    <div className="flex min-w-0 items-center gap-3" aria-live="polite">
      <p className="nums shrink-0 text-[15px]">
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
      <div aria-hidden className="flex gap-1.5">
        {Array.from({ length: steps.count }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-[3px] w-14 rounded-full',
              index <= steps.index ? 'bg-primary' : 'bg-meter-off',
            )}
          />
        ))}
      </div>
    </div>
  );
}
