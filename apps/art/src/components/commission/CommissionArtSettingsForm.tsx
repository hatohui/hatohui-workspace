'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import {
  Button,
  Input,
  Label,
  SearchableSelect,
  Spinner,
  Switch,
  useToast,
} from '@hatohui/ui';
import type {
  CommissionSettingsDto,
  UpsertCommissionSettingsDto,
} from '@hatohui/models';
import { CURRENCY_NAMES, SUPPORTED_CURRENCIES } from '@/constants/commission';
import {
  PaymentMethodListEditor,
  type PaymentMethodDraft,
} from './PaymentMethodListEditor';

const CURRENCY_OPTIONS = SUPPORTED_CURRENCIES.map((code) => ({
  value: code,
  label: `${code} - ${CURRENCY_NAMES[code]}`,
}));

export function CommissionArtSettingsForm({
  initial,
  saving,
  onSave,
}: {
  initial: CommissionSettingsDto;
  saving: boolean;
  onSave: (dto: UpsertCommissionSettingsDto) => Promise<unknown>;
}) {
  const { t } = useTranslation('art');
  const toast = useToast();
  const [currency, setCurrency] = useState<CommissionSettingsDto['currency']>(
    initial.currency,
  );
  const [autoAccept, setAutoAccept] = useState(initial.autoAccept);
  const [declineEmail, setDeclineEmail] = useState(initial.declineEmail);
  const [retentionDays, setRetentionDays] = useState(
    String(initial.retentionDays),
  );
  const [galleryPostDefault, setGalleryPostDefault] = useState(
    initial.galleryPostDefault,
  );
  const [privateFee, setPrivateFee] = useState(
    initial.privateFee == null ? '' : String(initial.privateFee),
  );
  const [email, setEmail] = useState(initial.notificationEmail ?? '');
  const [methods, setMethods] = useState<PaymentMethodDraft[]>(
    initial.paymentMethods.map((m) => ({
      name: m.name,
      instructions: m.instructions ?? '',
    })),
  );

  const save = async () => {
    try {
      await onSave({
        currency,
        autoAccept,
        declineEmail,
        retentionDays: Number(retentionDays),
        galleryPostDefault,
        privateFee: privateFee.trim() ? Number(privateFee) : null,
        notificationEmail: email.trim() || null,
        paymentMethods: methods
          .filter((m) => m.name.trim())
          .map((m) => ({
            name: m.name.trim(),
            instructions: m.instructions.trim() || null,
          })),
      });
      toast.success(t('app.commissionSettings.saved'));
    } catch {
      toast.error(t('app.commissionSettings.saveFailed'));
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="art-currency">
            {t('app.commissionSettings.currency')}
          </Label>
          <SearchableSelect
            id="art-currency"
            value={currency}
            options={CURRENCY_OPTIONS}
            placeholder={t('app.commissionSettings.currency')}
            searchPlaceholder={t(
              'app.commissionSettings.currencySearchPlaceholder',
            )}
            emptyLabel={t('app.commissionSettings.currencyEmpty')}
            onChange={(value) =>
              setCurrency(value as CommissionSettingsDto['currency'])
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="art-notify-email">
            {t('app.commissionSettings.notificationEmail')}
          </Label>
          <Input
            id="art-notify-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t(
              'app.commissionSettings.notificationEmailPlaceholder',
            )}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="art-auto-accept"
          checked={autoAccept}
          onCheckedChange={setAutoAccept}
        />
        <Label htmlFor="art-auto-accept">
          {t('app.commissionSettings.autoAccept')}
        </Label>
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="art-decline-email"
          checked={declineEmail}
          onCheckedChange={setDeclineEmail}
        />
        <Label htmlFor="art-decline-email">
          {t('app.commissionSettings.declineEmail')}
        </Label>
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="art-gallery-default"
          checked={galleryPostDefault}
          onCheckedChange={setGalleryPostDefault}
        />
        <Label htmlFor="art-gallery-default">
          {t('app.commissionSettings.galleryPostDefault')}
        </Label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="art-retention-days">
            {t('app.commissionSettings.retentionDays')}
          </Label>
          <Input
            id="art-retention-days"
            type="number"
            min={1}
            max={365}
            value={retentionDays}
            onChange={(event) => setRetentionDays(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {t('app.commissionSettings.retentionDaysHint')}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="art-private-fee">
            {t('app.commissionSettings.privateFee')}
          </Label>
          <Input
            id="art-private-fee"
            type="number"
            min={0}
            value={privateFee}
            onChange={(event) => setPrivateFee(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {t('app.commissionSettings.privateFeeHint')}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label>{t('app.commissionSettings.paymentMethods')}</Label>
        <PaymentMethodListEditor methods={methods} onChange={setMethods} />
      </div>

      <Button disabled={saving} onClick={() => void save()}>
        {saving && <Spinner className="size-4" />}
        {t('app.commissionSettings.save')}
      </Button>
    </div>
  );
}
