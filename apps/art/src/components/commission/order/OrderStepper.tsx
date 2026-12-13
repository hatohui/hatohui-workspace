'use client';

import { Check } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { ORDER_STEPS } from '@/constants/commission';
import type { useCommissionSteps } from '@/hooks/useCommissionSteps';

export function OrderStepper({
  steps,
}: {
  steps: ReturnType<typeof useCommissionSteps>;
}) {
  const { t } = useTranslation('art');

  return (
    <nav
      aria-label={t('commission.order.steps.label')}
      id="order-steps"
      className="scroll-mt-24"
    >
      <ol className="flex items-center gap-2 sm:gap-3">
        {ORDER_STEPS.map((step, index) => {
          const label = t(`commission.order.steps.${step}`);
          const isDone = index < steps.index;
          const isCurrent = index === steps.index;
          return (
            <li
              key={step}
              className="flex flex-1 items-center gap-2 last:flex-none sm:gap-3"
            >
              <button
                type="button"
                disabled={!isDone}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={
                  isDone
                    ? t('commission.order.steps.done', { step: label })
                    : undefined
                }
                onClick={() => steps.goTo(step)}
                className={cn(
                  'flex min-h-11 items-center gap-2 rounded-lg text-[15px] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                  isDone && 'cursor-pointer text-text-2 hover:text-foreground',
                  isCurrent && 'font-semibold text-foreground',
                  !isDone && !isCurrent && 'text-text-2',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'nums flex size-6 shrink-0 items-center justify-center rounded-full text-xs',
                    isCurrent && 'bg-primary text-primary-foreground',
                    isDone && 'bg-tint-coral text-accent-foreground',
                    !isDone && !isCurrent && 'border-[1.5px] border-control',
                  )}
                >
                  {isDone ? (
                    <Check className="size-3.5" strokeWidth={3} />
                  ) : (
                    index + 1
                  )}
                </span>
                {/* Four labels don't fit a phone; the current one always shows. */}
                <span className={cn(!isCurrent && 'sr-only sm:not-sr-only')}>
                  {label}
                </span>
              </button>
              {index < ORDER_STEPS.length - 1 && (
                <span aria-hidden className="h-px min-w-3 flex-1 bg-edge" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
