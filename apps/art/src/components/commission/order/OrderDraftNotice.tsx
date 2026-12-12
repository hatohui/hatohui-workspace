'use client';

import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';
import { CARD_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';

export function OrderDraftNotice({ onClear }: { onClear: () => void }) {
  const { t } = useTranslation('art');

  return (
    <div
      role="status"
      className={cn(
        CARD_CLASS,
        'flex flex-wrap items-center justify-between gap-2 py-2 pr-2 pl-5',
      )}
    >
      <p className="text-[15px]">{t('commission.order.draftRestored')}</p>
      <Button
        type="button"
        variant="ghost"
        className={QUIET_BUTTON_CLASS}
        onClick={onClear}
      >
        {t('commission.form.clear')}
      </Button>
    </div>
  );
}
