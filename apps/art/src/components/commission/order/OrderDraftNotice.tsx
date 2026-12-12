'use client';

import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';
import { CARD_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';

export function OrderDraftNotice({ onClear }: { onClear: () => void }) {
  const { t } = useTranslation('art');

  return (
    <div
      role="status"
      className={cn(CARD_CLASS, 'flex items-center gap-3 py-1.5 pr-1.5 pl-4')}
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
    </div>
  );
}
