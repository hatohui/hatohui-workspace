'use client';

import { X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';
import { CARD_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';

export function OrderDraftNotice({
  onClear,
  onDismiss,
}: {
  onClear: () => void;
  onDismiss: () => void;
}) {
  const { t } = useTranslation('art');

  return (
    <div
      role="status"
      className={cn(CARD_CLASS, 'flex items-center gap-1 py-1.5 pr-1.5 pl-4')}
    >
      <p className="min-w-0 flex-1 text-[15px]">
        {t('commission.order.draftRestored')}
      </p>
      <Button
        type="button"
        variant="ghost"
        className={cn(QUIET_BUTTON_CLASS, 'shrink-0')}
        onClick={onClear}
      >
        {t('commission.form.clear')}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('commission.order.dismissDraftNotice')}
        className="size-11 shrink-0 rounded-lg text-text-2 hover:bg-sunken hover:text-foreground"
        onClick={onDismiss}
      >
        <X aria-hidden className="size-5" />
      </Button>
    </div>
  );
}
