'use client';

import { useTranslation } from '@hatohui/i18n';
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  cn,
} from '@hatohui/ui';
import {
  CARD_CLASS,
  FIELD_SCOPE_CLASS,
  OUTLINE_BUTTON_CLASS,
} from '@/constants/ui';
import type { useClientPreferences } from '@/hooks/useClientPreferences';
import { EMAIL_CONTACT_PLATFORM } from '@/constants/commission';

export function OrderContactCard({
  preferences,
}: {
  preferences: ReturnType<typeof useClientPreferences>;
}) {
  const { t } = useTranslation('art');

  return (
    <section
      className={cn(
        CARD_CLASS,
        FIELD_SCOPE_CLASS,
        'space-y-4 px-5 py-5 sm:px-6',
      )}
    >
      <div className="space-y-1">
        <h2 className="text-[15px] font-semibold">
          {t('orders.settings.contact')}
        </h2>
        <p className="text-[14px] text-text-2" aria-live="polite">
          {preferences.justSaved
            ? t('orders.settings.contactSaved')
            : t('orders.settings.contactHint')}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[12rem_1fr_auto]">
        <Select
          value={preferences.platform}
          onValueChange={preferences.setPlatform}
        >
          <SelectTrigger aria-label={t('commission.form.contactLabel')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={EMAIL_CONTACT_PLATFORM}>
              {t('commission.form.contactEmail')}
            </SelectItem>
            {preferences.platforms.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {preferences.needsValue ? (
          <Input
            value={preferences.value}
            onChange={(event) => preferences.setValue(event.target.value)}
            placeholder={t('orders.settings.contactValuePlaceholder')}
            aria-label={t('orders.settings.contactValuePlaceholder')}
          />
        ) : (
          <span className="hidden sm:block" />
        )}
        <Button
          variant="outline"
          disabled={!preferences.canSaveContact || preferences.isSaving}
          onClick={preferences.saveContact}
          className={OUTLINE_BUTTON_CLASS}
        >
          {preferences.isSaving && <Spinner />}
          {t('orders.passcode.save')}
        </Button>
      </div>
    </section>
  );
}
