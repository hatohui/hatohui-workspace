'use client';

import type { ReactNode } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { OrderFormFieldConfigDto } from '@hatohui/models';
import { Switch } from '@hatohui/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import { BUILDER_LIMITS, type BuilderField } from '@/lib/order-form-builder';
import { OrderFormNumberBox } from './OrderFormNumberBox';
import { OrderFormProblem } from './OrderFormProblem';

const parseCount = (limit: number) => (text: string) => {
  const digits = text.replace(/[^\d]/g, '');
  return digits ? Math.min(Number(digits), limit) : null;
};
const formatCount = (value: number | null | undefined) =>
  value == null ? '' : String(value);

function Setting({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <span className="block text-[13px] font-medium text-text-2">{label}</span>
      {children}
    </div>
  );
}

/** Settings beyond choices: limits, per-unit and rush prices, the private fee. */
export function OrderFormFieldSettings({
  field,
  money,
  hasRangeProblem,
  onConfig,
  onKind,
}: {
  field: BuilderField;
  money: OrderFormMoney;
  hasRangeProblem: boolean;
  onConfig: (patch: Partial<OrderFormFieldConfigDto>, target: string) => void;
  onKind: (kind: BuilderField['kind']) => void;
}) {
  const { t } = useTranslation('art');
  const { config } = field;
  const unset = (value: number | null) => value ?? undefined;
  const count = (
    key: keyof OrderFormFieldConfigDto,
    label: string,
    limit: number,
  ) => (
    <Setting label={label}>
      <OrderFormNumberBox
        value={config[key] as number | undefined}
        parse={parseCount(limit)}
        format={formatCount}
        label={label}
        invalid={hasRangeProblem && (key === 'min' || key === 'max')}
        placeholder={
          key === 'maxLength' ? t('app.orderForms.text.noLimit') : undefined
        }
        onChange={(value) =>
          onConfig(
            {
              [key]:
                value === 0 && key !== 'min' && key !== 'max'
                  ? undefined
                  : unset(value),
            },
            key,
          )
        }
      />
    </Setting>
  );
  const price = (
    key: 'unitAmount' | 'rushAmount' | 'privateFee',
    label: string,
  ) => (
    <Setting label={label}>
      <OrderFormNumberBox
        value={config[key]}
        parse={money.parse}
        format={money.toInput}
        prefix={`+${money.symbol}`}
        label={label}
        onChange={(value) => onConfig({ [key]: unset(value) }, key)}
      />
    </Setting>
  );

  if (field.kind === 'SHORT_TEXT' || field.kind === 'LONG_TEXT') {
    return (
      <div className="flex flex-wrap items-end gap-4">
        {!field.systemKey && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <Switch
              checked={field.kind === 'LONG_TEXT'}
              onCheckedChange={(long) =>
                onKind(long ? 'LONG_TEXT' : 'SHORT_TEXT')
              }
            />
            {t('app.orderForms.text.long')}
          </label>
        )}
        <div className="w-48">
          {count(
            'maxLength',
            t('app.orderForms.text.maxLength'),
            BUILDER_LIMITS.maxLength,
          )}
        </div>
      </div>
    );
  }
  if (field.kind === 'NUMBER') {
    return (
      <div className="space-y-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {price('unitAmount', t('app.orderForms.number.unit'))}
          {count('min', t('app.orderForms.number.min'), BUILDER_LIMITS.amount)}
          {count('max', t('app.orderForms.number.max'), BUILDER_LIMITS.amount)}
        </div>
        {hasRangeProblem && (
          <OrderFormProblem>
            {t('app.orderForms.number.rangeProblem')}
          </OrderFormProblem>
        )}
      </div>
    );
  }
  if (field.kind === 'DATE') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {price('rushAmount', t('app.orderForms.date.rushAmount'))}
        {count(
          'rushDays',
          t('app.orderForms.date.rushDays'),
          BUILDER_LIMITS.rushDays,
        )}
      </div>
    );
  }
  if (field.kind === 'IMAGES') {
    return (
      <div className="w-48">
        {count(
          'maxFiles',
          t('app.orderForms.references.maxFiles'),
          BUILDER_LIMITS.maxFiles,
        )}
      </div>
    );
  }
  if (field.kind === 'GALLERY_CONSENT') {
    return (
      <div className="sm:w-72">
        {price('privateFee', t('app.orderForms.gallery.privateFee'))}
      </div>
    );
  }
  return null;
}
