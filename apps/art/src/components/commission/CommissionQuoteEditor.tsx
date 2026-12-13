'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionDto } from '@hatohui/models';
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hatohui/ui';
import { useCommissionPricingEstimate } from '@/hooks/useCommissionPricingEstimate';
import { PAYMENT_STATUS_OPTIONS } from '@/constants/commission';

export function CommissionQuoteEditor({
  commission,
  paymentStatus,
  onSaveQuote,
  onSavePaymentStatus,
}: {
  commission: CommissionDto;
  paymentStatus: CommissionDto['paymentStatus'];
  onSaveQuote: (data: {
    commissionTypeId?: string | null;
    optionKey?: string | null;
    addonKeys?: string[];
    quote?: number | null;
  }) => Promise<unknown>;
  onSavePaymentStatus: (
    status: CommissionDto['paymentStatus'],
  ) => Promise<unknown>;
}) {
  const { t } = useTranslation('art');
  const pricing = useCommissionPricingEstimate(
    commission.artistId,
    commission.commissionTypeId ?? undefined,
    commission.optionKey ?? undefined,
    commission.addonKeys,
  );
  const [quoteInput, setQuoteInput] = useState(
    commission.quote !== null ? String(commission.quote / 100) : '',
  );

  return (
    <div className="grid grid-cols-2 gap-4 rounded-lg border border-border p-4">
      <div>
        <Label>{t('commission.form.commissionTypeLabel')}</Label>
        <Select
          value={commission.commissionTypeId ?? ''}
          onValueChange={(value) =>
            void onSaveQuote({ commissionTypeId: value, optionKey: null })
          }
        >
          <SelectTrigger>
            <SelectValue
              placeholder={t('commission.form.commissionTypePlaceholder')}
            />
          </SelectTrigger>
          <SelectContent>
            {pricing.types.map((type) => (
              <SelectItem key={type.id} value={type.id}>
                {t(`commission.type.${type.key}.label`, {
                  defaultValue: type.label,
                })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {commission.formVersion === null && (
        <div>
          <Label>{t('commission.form.optionLabel')}</Label>
          <Select
            value={commission.optionKey ?? ''}
            onValueChange={(value) => void onSaveQuote({ optionKey: value })}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={t('commission.form.optionPlaceholder')}
              />
            </SelectTrigger>
            <SelectContent>
              {pricing.optionsForType.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div>
        <Label htmlFor="quote">{t('commission.form.estimateLabel')} ($)</Label>
        <div className="flex gap-2">
          <Input
            id="quote"
            type="number"
            value={quoteInput}
            onChange={(event) => setQuoteInput(event.target.value)}
          />
          <Button
            size="sm"
            onClick={() =>
              void onSaveQuote({
                quote: quoteInput ? Math.round(Number(quoteInput) * 100) : null,
              })
            }
          >
            {t('gallery.upload.save')}
          </Button>
        </div>
      </div>

      <div>
        <Label>{t('commission.admin.detail.paymentStatus')}</Label>
        <Select
          value={paymentStatus}
          onValueChange={(value) =>
            void onSavePaymentStatus(value as CommissionDto['paymentStatus'])
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAYMENT_STATUS_OPTIONS.map((option) => (
              <SelectItem key={option} value={option}>
                {t(`commission.paymentStatus.${option}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
