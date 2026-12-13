'use client';

import { useTranslation } from '@hatohui/i18n';
import type { PasscodeSource } from '@hatohui/models';
import { Button, cn } from '@hatohui/ui';
import { CARD_CLASS, OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { useClientPasscode } from '@/hooks/useClientPasscode';
import { OrderPasscodeForm } from './OrderPasscodeForm';

export function OrderPasscodeCard({
  code,
  source,
}: {
  code: string;
  source: PasscodeSource | null;
}) {
  const { t } = useTranslation('art');
  const passcode = useClientPasscode(code);

  return (
    <section className={cn(CARD_CLASS, 'space-y-4 px-5 py-5 sm:px-6')}>
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-56 space-y-1">
          <h2 className="text-[15px] font-semibold">
            {t('orders.passcode.title')}
          </h2>
          <p className="text-[14px] text-text-2">
            {passcode.justSaved
              ? t('orders.passcode.saved')
              : t(`orders.passcode.source.${source ?? 'NONE'}`)}
          </p>
        </div>
        {!passcode.isEditing && (
          <Button
            variant="outline"
            onClick={passcode.startEditing}
            className={OUTLINE_BUTTON_CLASS}
          >
            {source ? t('orders.passcode.change') : t('orders.passcode.set')}
          </Button>
        )}
      </div>
      {passcode.isEditing && <OrderPasscodeForm passcode={passcode} />}
    </section>
  );
}
