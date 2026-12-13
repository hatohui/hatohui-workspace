'use client';

import { Check } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';

export function RequestDecision({
  name,
  disabled,
  onAccept,
  onDecline,
  className,
  compact = false,
}: {
  name: string;
  disabled: boolean;
  onAccept: () => void;
  onDecline: () => void;
  className?: string;
  compact?: boolean;
}) {
  const { t } = useTranslation('art');
  const size = compact ? 'px-4 has-[>svg]:px-4' : '';

  return (
    <div className={cn('relative z-10 flex gap-2', className)}>
      <Button
        variant="outline"
        disabled={disabled}
        onClick={onDecline}
        aria-label={t('app.inbox.card.declineName', { name })}
        className={cn(OUTLINE_BUTTON_CLASS, size, 'flex-1 sm:flex-none')}
      >
        {t('app.inbox.card.decline')}
      </Button>
      <Button
        disabled={disabled}
        onClick={onAccept}
        aria-label={t('app.inbox.card.acceptName', { name })}
        className={cn(PRIMARY_BUTTON_CLASS, size, 'flex-1 sm:flex-none')}
      >
        <Check aria-hidden />
        {t('app.inbox.card.accept')}
      </Button>
    </div>
  );
}
