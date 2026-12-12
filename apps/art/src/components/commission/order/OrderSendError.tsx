'use client';

import { AlertCircle, RotateCw } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';

export function OrderSendError({ isSending }: { isSending: boolean }) {
  const { t } = useTranslation('art');

  return (
    <div
      role="alert"
      className={cn(CARD_CLASS, 'flex gap-3 border-l-4 border-primary p-5')}
    >
      <AlertCircle
        className="mt-0.5 size-5 shrink-0 text-accent-foreground"
        aria-hidden
      />
      <div className="space-y-3">
        <div>
          <p className="text-[15px] font-semibold">
            {t('commission.order.failedTitle')}
          </p>
          <p className="text-[15px] text-text-2">
            {t('commission.order.failedBody')}
          </p>
        </div>
        <Button
          type="submit"
          disabled={isSending}
          className={PRIMARY_BUTTON_CLASS}
        >
          {t('commission.order.retry')}
          <RotateCw />
        </Button>
      </div>
    </div>
  );
}
