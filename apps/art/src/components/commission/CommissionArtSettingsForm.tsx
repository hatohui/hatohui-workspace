'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Check, CircleAlert, Mail } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Button,
  Input,
  SearchableSelect,
  Spinner,
  Switch,
  cn,
} from '@hatohui/ui';
import type {
  CommissionSettingsDto,
  RetentionDaysDto,
  UpsertCommissionSettingsDto,
} from '@hatohui/models';
import { CURRENCY_NAMES, SUPPORTED_CURRENCIES } from '@/constants/commission';
import { CARD_CLASS, FIELD_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';

const CURRENCY_OPTIONS = SUPPORTED_CURRENCIES.map((code) => ({
  value: code,
  label: `${code}, ${CURRENCY_NAMES[code]}`,
}));

const RETENTION_KEYS = ['completed', 'cancelled', 'declined'] as const;
type RetentionKey = (typeof RETENTION_KEYS)[number];
type RetentionDraft = Record<RetentionKey, string>;

const SAVED_MS = 2500;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function retentionDraft(days: RetentionDaysDto): RetentionDraft {
  return {
    completed: String(days.completed),
    cancelled: String(days.cancelled),
    declined: String(days.declined),
  };
}

function validDays(value: string, max: number): boolean {
  if (!/^\d+$/.test(value.trim())) return false;
  const days = Number(value);
  return days >= 1 && days <= max;
}

function Card({
  id,
  title,
  description,
  className,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(CARD_CLASS, 'p-5 sm:p-6', className)}
    >
      <h2 id={id} className="text-[17px] font-semibold">
        {title}
      </h2>
      {description && (
        <p className="mt-1 text-[14px] leading-relaxed text-text-2">
          {description}
        </p>
      )}
      <div className="mt-2 divide-y divide-edge">{children}</div>
    </section>
  );
}

function SwitchRow({
  id,
  title,
  hint,
  checked,
  onCheckedChange,
}: {
  id: string;
  title: string;
  hint?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex min-h-14 items-center gap-4 py-3">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-[15px] font-medium">{title}</span>
        {hint && (
          <span className="mt-0.5 block text-[13px] text-text-2">{hint}</span>
        )}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="mt-2 flex items-center gap-1.5 text-[14px] text-destructive"
    >
      <CircleAlert aria-hidden className="size-4 shrink-0" />
      {children}
    </p>
  );
}

export function CommissionArtSettingsForm({
  initial,
  onSave,
}: {
  initial: CommissionSettingsDto;
  onSave: (dto: UpsertCommissionSettingsDto) => Promise<unknown>;
}) {
  const { t } = useTranslation('art');
  const id = useId();
  const [currency, setCurrency] = useState(initial.currency);
  const [autoAccept, setAutoAccept] = useState(initial.autoAccept);
  const [declineEmail, setDeclineEmail] = useState(initial.declineEmail);
  const [galleryPostDefault, setGalleryPostDefault] = useState(
    initial.galleryPostDefault,
  );
  const [email, setEmail] = useState(initial.notificationEmail ?? '');
  const [retention, setRetention] = useState(() =>
    retentionDraft(initial.retention),
  );
  const [triedSave, setTriedSave] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const touched = () => {
    setSaveFailed(false);
    setJustSaved(false);
  };

  const emailInvalid = email.trim() !== '' && !EMAIL_PATTERN.test(email.trim());
  const daysInvalid = (key: RetentionKey) =>
    !validDays(retention[key], initial.retentionMax[key]);
  const hasProblem = emailInvalid || RETENTION_KEYS.some(daysInvalid);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTriedSave(true);
    if (hasProblem) return;
    setIsSaving(true);
    touched();
    try {
      await onSave({
        currency,
        autoAccept,
        declineEmail,
        galleryPostDefault,
        notificationEmail: email.trim() || null,
        retention: {
          completed: Number(retention.completed),
          cancelled: Number(retention.cancelled),
          declined: Number(retention.declined),
        },
        // Not on this page; saved values pass through unchanged.
        privateFee: initial.privateFee,
        paymentMethods: initial.paymentMethods.map((method) => ({
          name: method.name,
          instructions: method.instructions,
        })),
      });
      setTriedSave(false);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), SAVED_MS);
    } catch {
      setSaveFailed(true);
    } finally {
      setIsSaving(false);
    }
  };

  const requests = (
    <Card
      id={`${id}-requests`}
      title={t('app.commissionSettings.requests')}
      className="order-1"
    >
      <SwitchRow
        id={`${id}-auto-accept`}
        title={t('app.commissionSettings.autoAccept')}
        hint={t('app.commissionSettings.autoAcceptHint')}
        checked={autoAccept}
        onCheckedChange={(value) => {
          setAutoAccept(value);
          touched();
        }}
      />
      <SwitchRow
        id={`${id}-decline-email`}
        title={t('app.commissionSettings.declineEmail')}
        checked={declineEmail}
        onCheckedChange={(value) => {
          setDeclineEmail(value);
          touched();
        }}
      />
      <div className="py-3 sm:flex sm:items-start sm:gap-4">
        <label
          htmlFor={`${id}-email`}
          className="block text-[15px] font-medium sm:min-h-11 sm:flex-1 sm:content-center"
        >
          {t('app.commissionSettings.notificationEmail')}
        </label>
        <div className="mt-2 sm:mt-0 sm:w-64">
          <div className="relative">
            <Mail
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-2"
            />
            <Input
              id={`${id}-email`}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder={t(
                'app.commissionSettings.notificationEmailPlaceholder',
              )}
              value={email}
              aria-invalid={triedSave && emailInvalid}
              aria-describedby={
                triedSave && emailInvalid ? `${id}-email-error` : undefined
              }
              onChange={(event) => {
                setEmail(event.target.value);
                touched();
              }}
              className={cn(FIELD_CLASS, 'pl-10')}
            />
          </div>
          {triedSave && emailInvalid && (
            <FieldError id={`${id}-email-error`}>
              {t('app.commissionSettings.emailInvalid')}
            </FieldError>
          )}
        </div>
      </div>
    </Card>
  );

  const keep = (
    <Card
      id={`${id}-keep`}
      title={t('app.commissionSettings.keepTitle')}
      description={t('app.commissionSettings.keepBody')}
      className="order-2"
    >
      {RETENTION_KEYS.map((key) => {
        const max = initial.retentionMax[key];
        const inputId = `${id}-keep-${key}`;
        const showError =
          daysInvalid(key) && (triedSave || retention[key].trim() !== '');
        return (
          <div key={key} className="py-3">
            <div className="flex items-center gap-4">
              <label htmlFor={inputId} className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium">
                  {t(`app.commissionSettings.keep.${key}`)}
                </span>
                <span
                  id={`${inputId}-range`}
                  className="nums mt-0.5 block text-[13px] text-text-2"
                >
                  {t('app.commissionSettings.keepRange', { max })}
                </span>
              </label>
              <div className="relative w-32 shrink-0 sm:w-36">
                <Input
                  id={inputId}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={retention[key]}
                  aria-invalid={showError}
                  aria-describedby={
                    showError
                      ? `${inputId}-range ${inputId}-error`
                      : `${inputId}-range`
                  }
                  onChange={(event) => {
                    const value = event.target.value;
                    setRetention((current) => ({ ...current, [key]: value }));
                    touched();
                  }}
                  className={cn(
                    FIELD_CLASS,
                    'nums pr-14',
                    showError && 'border-destructive',
                  )}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[14px] text-text-2"
                >
                  {t('app.commissionSettings.days')}
                </span>
              </div>
            </div>
            {showError && (
              <FieldError id={`${inputId}-error`}>
                {t('app.commissionSettings.keepError', { max })}
              </FieldError>
            )}
          </div>
        );
      })}
    </Card>
  );

  const general = (
    <Card
      id={`${id}-general`}
      title={t('app.commissionSettings.general')}
      className="order-3"
    >
      <div className="py-3 sm:flex sm:items-center sm:gap-4">
        <label
          htmlFor={`${id}-currency`}
          className="block text-[15px] font-medium sm:flex-1"
        >
          {t('app.commissionSettings.currency')}
        </label>
        <div className="mt-2 sm:mt-0 sm:w-64">
          <SearchableSelect
            id={`${id}-currency`}
            value={currency}
            options={CURRENCY_OPTIONS}
            placeholder={t('app.commissionSettings.currency')}
            searchPlaceholder={t(
              'app.commissionSettings.currencySearchPlaceholder',
            )}
            emptyLabel={t('app.commissionSettings.currencyEmpty')}
            onChange={(value) => {
              setCurrency(value as CommissionSettingsDto['currency']);
              touched();
            }}
            className={cn(FIELD_CLASS, 'w-full')}
          />
        </div>
      </div>
      <SwitchRow
        id={`${id}-gallery`}
        title={t('app.commissionSettings.galleryPostDefault')}
        hint={t('app.commissionSettings.galleryPostDefaultHint')}
        checked={galleryPostDefault}
        onCheckedChange={(value) => {
          setGalleryPostDefault(value);
          touched();
        }}
      />
    </Card>
  );

  const actions = (
    <div className="order-4 space-y-3 lg:flex lg:flex-col lg:items-end">
      {saveFailed && (
        <p
          role="alert"
          className="flex items-center gap-1.5 text-[14px] text-destructive"
        >
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {t('app.commissionSettings.saveFailed')}
        </p>
      )}
      {triedSave && hasProblem && (
        <p role="alert" className="text-[14px] text-destructive">
          {t('app.commissionSettings.fixFirst')}
        </p>
      )}
      <Button
        type="submit"
        disabled={isSaving}
        className={cn(PRIMARY_BUTTON_CLASS, 'w-full lg:w-auto')}
      >
        {isSaving ? (
          <Spinner aria-hidden className="size-4" />
        ) : (
          <Check aria-hidden />
        )}
        {isSaving
          ? t('app.commissionSettings.saving')
          : justSaved
            ? t('app.commissionSettings.savedShort')
            : t('app.commissionSettings.save')}
      </Button>
      <span aria-live="polite" className="sr-only">
        {justSaved ? t('app.commissionSettings.saved') : ''}
      </span>
    </div>
  );

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6"
    >
      <div className="contents lg:flex lg:flex-col lg:gap-6">
        {requests}
        {general}
      </div>
      <div className="contents lg:flex lg:flex-col lg:gap-6">
        {keep}
        {actions}
      </div>
    </form>
  );
}
