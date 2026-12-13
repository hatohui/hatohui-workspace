'use client';

import { useTranslation } from '@hatohui/i18n';
import { Button, Spinner, cn } from '@hatohui/ui';
import { QUIET_BUTTON_CLASS } from '@/constants/ui';

export function QueueAccount({
  email,
  isSwitching,
  onSwitchEmail,
  className,
}: {
  email: string;
  isSwitching: boolean;
  onSwitchEmail: () => void;
  className?: string;
}) {
  const { t } = useTranslation('art');

  return (
    <div className={cn('flex min-w-0 items-center gap-1', className)}>
      {email && (
        <span className="truncate text-[15px] text-text-2">{email}</span>
      )}
      <Button
        type="button"
        variant="ghost"
        className={cn(QUIET_BUTTON_CLASS, 'px-2')}
        disabled={isSwitching}
        onClick={onSwitchEmail}
      >
        {isSwitching && <Spinner />}
        {t('queue.mine.switchEmail')}
      </Button>
    </div>
  );
}
