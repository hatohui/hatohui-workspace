'use client';

import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';

export function QueueProgressMeter({
  step,
  count,
}: {
  step: number;
  count: number;
}) {
  const { t } = useTranslation('art');

  return (
    <span
      role="img"
      aria-label={t('queue.progressLabel', { step, count })}
      className="flex shrink-0 items-center gap-1"
    >
      {Array.from({ length: count }).map((_, index) => (
        <span
          key={index}
          className={cn(
            'h-1.5 w-3.5 rounded-full',
            index < step ? 'bg-primary' : 'bg-meter-off',
          )}
        />
      ))}
    </span>
  );
}
