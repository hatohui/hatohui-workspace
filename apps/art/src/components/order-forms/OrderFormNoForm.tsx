'use client';

import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';

/** A type still on the default form: make its own, or edit the shared one. */
export function OrderFormNoForm({
  typeName,
  isStarting,
  failed,
  onMake,
  onEditDefault,
}: {
  typeName: string;
  isStarting: boolean;
  failed: boolean;
  onMake: () => void;
  onEditDefault: () => void;
}) {
  const { t } = useTranslation('art');
  return (
    <section className={cn(CARD_CLASS, 'max-w-2xl space-y-3 p-5 sm:p-6')}>
      <h2 className="font-serif text-xl">
        {t('app.orderForms.noForm.title', { type: typeName })}
      </h2>
      <p className="text-[15px] text-text-2">
        {t('app.orderForms.noForm.body', { type: typeName })}
      </p>
      {failed && (
        <p role="alert" className="text-[15px] text-destructive">
          {t('app.orderForms.noForm.failed')}
        </p>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          disabled={isStarting}
          onClick={onMake}
          className={OUTLINE_BUTTON_CLASS}
        >
          {t('app.orderForms.noForm.make', { type: typeName })}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onEditDefault}
          className={QUIET_BUTTON_CLASS}
        >
          {t('app.orderForms.noForm.editDefault')}
        </Button>
      </div>
    </section>
  );
}
