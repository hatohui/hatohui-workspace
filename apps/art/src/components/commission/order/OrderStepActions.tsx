'use client';

import { ArrowLeft, ArrowRight, Loader2, Send } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import type { useCommissionSteps } from '@/hooks/useCommissionSteps';

export function OrderStepActions({
  steps,
  isSending,
  compactBack = false,
  className,
}: {
  steps: ReturnType<typeof useCommissionSteps>;
  isSending: boolean;
  compactBack?: boolean;
  className?: string;
}) {
  const { t } = useTranslation('art');

  return (
    <div className={cn('flex gap-3', className)}>
      {!steps.isFirst && (
        <Button
          type="button"
          variant="outline"
          aria-label={compactBack ? t('commission.order.back') : undefined}
          className={cn(
            OUTLINE_BUTTON_CLASS,
            compactBack ? 'w-11 px-0 has-[>svg]:px-0' : 'w-32 flex-none',
          )}
          onClick={steps.back}
        >
          <ArrowLeft />
          {!compactBack && t('commission.order.back')}
        </Button>
      )}
      <Button
        type="submit"
        disabled={isSending}
        className={cn(PRIMARY_BUTTON_CLASS, 'flex-1 disabled:opacity-70')}
      >
        {steps.isLast ? (
          isSending ? (
            <>
              <Loader2 className="animate-spin" />
              {t('commission.order.sending')}
            </>
          ) : (
            <>
              {t('commission.order.send')}
              <Send />
            </>
          )
        ) : (
          <>
            {t('commission.order.continue')}
            {(!compactBack || !steps.isFirst) && <ArrowRight />}
          </>
        )}
      </Button>
    </div>
  );
}
