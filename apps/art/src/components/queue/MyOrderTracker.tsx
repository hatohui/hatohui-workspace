'use client';

import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { ORDER_PROGRESS_STEPS } from '@/constants/queue';

export function MyOrderTracker({ step }: { step: number }) {
  const { t } = useTranslation('art');

  return (
    <ol className="grid grid-cols-5 gap-1.5">
      {ORDER_PROGRESS_STEPS.map((key, index) => {
        const position = index + 1;
        const isReached = position <= step;
        const isCurrent = position === step;
        return (
          <li
            key={key}
            aria-current={isCurrent ? 'step' : undefined}
            className="min-w-0 space-y-2"
          >
            <span
              aria-hidden
              className={cn(
                'block h-1 rounded-full',
                isReached ? 'bg-primary' : 'bg-meter-off',
              )}
            />
            <span
              className={cn(
                'block truncate text-[12px] sm:text-[13px]',
                isCurrent && 'font-semibold text-accent-foreground',
                !isCurrent && isReached && 'text-foreground',
                !isReached && 'text-text-2',
              )}
            >
              {t(`queue.progress.${key}`)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
