'use client';

import { useId, type ReactNode } from 'react';
import {
  CalendarDays,
  CircleAlert,
  Loader2,
  Mail,
  Send,
  Trash2,
} from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type {
  QuoteLineDto,
  QuoteOrderStepDto,
  QuoteTimingDto,
} from '@hatohui/models';
import { Button, Input, Textarea, cn } from '@hatohui/ui';
import { OrderFormNumberBox } from '@/components/order-forms/OrderFormNumberBox';
import {
  FIELD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  QUOTE_FORM_LIMITS,
  formatDay,
  keepDueStage,
  type QuoteForm,
  type QuoteFormStage,
  type QuoteProblem,
} from '@/lib/quote-review';
import { QuoteLockedPayments } from './QuoteLockedPayments';
import { QuotePaymentsEditor } from './QuotePaymentsEditor';
import { QuoteStagesEditor } from './QuoteStagesEditor';

const SECTION_CLASS = 'space-y-3 border-t border-edge pt-5';
const LABEL_CLASS = 'block text-[15px] font-semibold';

function Section({
  title,
  aside,
  children,
}: {
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={SECTION_CLASS}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className={LABEL_CLASS}>{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function workingDaysText(
  t: ReturnType<typeof useTranslation>['t'],
  timing: QuoteTimingDto,
) {
  const days = timing.queueDays + timing.workDays;
  if (days <= 0) return null;
  if (days < 10) return t('app.quote.timingDays', { count: days });
  return t('app.quote.timingWeeks', { count: Math.round(days / 5) });
}

/** The quote being written: price, stages, payment steps, date and message. */
export function QuoteEditor({
  form,
  breakdown,
  pricesQuote,
  sentQuote,
  timing,
  clientName,
  recipient,
  lockedSteps,
  problems,
  showProblems,
  isSending,
  sendFailed,
  money,
  today,
  onChange,
  onDiscard,
  onCancel,
  onSend,
}: {
  form: QuoteForm;
  breakdown: QuoteLineDto[];
  pricesQuote: number;
  /** What the client was sent before, while editing a sent quote. */
  sentQuote: number | null;
  timing: QuoteTimingDto;
  clientName: string;
  recipient: string;
  /** The order's own steps, once one of them is paid. */
  lockedSteps: QuoteOrderStepDto[] | null;
  problems: Set<QuoteProblem>;
  showProblems: boolean;
  isSending: boolean;
  sendFailed: boolean;
  money: OrderFormMoney;
  today: string;
  onChange: (form: QuoteForm) => void;
  onDiscard: () => void;
  onCancel: () => void;
  onSend: () => void;
}) {
  const { t, i18n } = useTranslation('art');
  const ids = useId();
  const priceId = `${ids}-price`;
  const dateId = `${ids}-date`;
  const messageId = `${ids}-message`;
  const noteId = `${ids}-note`;
  const noteErrorId = `${ids}-note-error`;
  const editingSent = sentQuote != null;
  const disabled = isSending;
  const quote = form.quote ?? 0;

  const setStages = (stages: QuoteFormStage[]) =>
    onChange({
      ...form,
      stages,
      payments: form.payments.map((payment) => ({
        ...payment,
        stageKey: keepDueStage(payment.stageKey, form.stages, stages),
      })),
    });

  const timingText = workingDaysText(t, timing);
  const askedText = timing.asked
    ? t('app.quote.asked', {
        name: clientName,
        date: formatDay(timing.asked, i18n.language),
      })
    : null;
  const priceMissing = showProblems && problems.has('price');
  const noteMissing = showProblems && problems.has('note');

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
      className="space-y-5"
    >
      <section className="space-y-3">
        <label htmlFor={priceId} className={LABEL_CLASS}>
          {t('app.quote.price')}
        </label>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <OrderFormNumberBox
            id={priceId}
            value={form.quote}
            parse={money.parse}
            format={money.toInput}
            prefix={money.symbol}
            label={t('app.quote.price')}
            invalid={
              priceMissing || (showProblems && problems.has('belowPaid'))
            }
            disabled={disabled}
            className="h-13 w-full text-[22px] font-semibold sm:w-44"
            onChange={(value) => onChange({ ...form, quote: value })}
          />
          <p className="nums text-[15px] text-text-2">
            {editingSent
              ? t('app.quote.was', { price: money.money(sentQuote) })
              : t('app.quote.fromPrices', {
                  price: money.money(pricesQuote),
                })}
          </p>
        </div>
        {priceMissing && (
          <p className="text-[13px] text-destructive">
            {t('app.quote.priceMissing')}
          </p>
        )}
        {!editingSent && breakdown.length > 0 && (
          <dl className="nums space-y-1.5 rounded-lg bg-sunken px-4 py-3 text-[14px]">
            {breakdown.map((line, index) => (
              <div key={index} className="flex justify-between gap-3">
                <dt className="min-w-0 text-text-2">{line.label}</dt>
                <dd className="shrink-0">
                  {index === 0
                    ? money.money(line.amount)
                    : line.amount < 0
                      ? `− ${money.money(-line.amount)}`
                      : `+ ${money.money(line.amount)}`}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {editingSent && (
        <section className="space-y-2">
          <label htmlFor={noteId} className={LABEL_CLASS}>
            {t('app.quote.note')}
          </label>
          <Textarea
            id={noteId}
            value={form.note}
            maxLength={QUOTE_FORM_LIMITS.note}
            disabled={disabled}
            placeholder={t('app.quote.notePlaceholder', { name: clientName })}
            aria-invalid={noteMissing || undefined}
            aria-describedby={noteMissing ? noteErrorId : undefined}
            onChange={(event) =>
              onChange({ ...form, note: event.target.value })
            }
            className={cn(
              'min-h-20 rounded-lg border-control bg-field text-[15px] shadow-none dark:bg-field',
              noteMissing && 'border-destructive',
            )}
          />
          {noteMissing && (
            <p
              id={noteErrorId}
              className="flex items-center gap-1.5 text-[13px] text-destructive"
            >
              <CircleAlert aria-hidden className="size-4" />
              {t('app.quote.noteMissing', { name: clientName })}
            </p>
          )}
        </section>
      )}

      <Section title={t('app.quote.stages')}>
        <QuoteStagesEditor
          stages={form.stages}
          showProblems={showProblems}
          disabled={disabled}
          onChange={setStages}
        />
      </Section>

      <Section
        title={t('app.quote.payments')}
        aside={
          !lockedSteps && (
            <span className="text-[13px] text-text-2">
              {t('app.quote.paymentsFrom')}
            </span>
          )
        }
      >
        {lockedSteps ? (
          <div className="space-y-3">
            <p className="text-[14px] text-text-2">
              {t('app.quote.paymentsLocked')}
            </p>
            <QuoteLockedPayments
              steps={lockedSteps}
              quote={form.quote}
              dueSteps={form.dueSteps}
              belowPaid={problems.has('belowPaid')}
              money={money}
              disabled={disabled}
              onDueSteps={(dueSteps) => onChange({ ...form, dueSteps })}
            />
          </div>
        ) : (
          <QuotePaymentsEditor
            payments={form.payments}
            stages={form.stages}
            quote={quote}
            money={money}
            showProblems={showProblems}
            disabled={disabled}
            onChange={(payments) => onChange({ ...form, payments })}
          />
        )}
      </Section>

      <section className={SECTION_CLASS}>
        <label htmlFor={dateId} className={LABEL_CLASS}>
          {t('app.quote.finishedBy')}
        </label>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="relative w-full sm:w-56">
            <CalendarDays
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-2"
            />
            <Input
              id={dateId}
              type="date"
              min={today}
              value={form.deadline}
              disabled={disabled}
              onChange={(event) =>
                onChange({ ...form, deadline: event.target.value })
              }
              className={cn(FIELD_CLASS, 'nums pl-10')}
            />
          </div>
          {(timingText || askedText) && (
            <p className="min-w-0 flex-1 text-[14px] text-text-2">
              {[timingText, askedText].filter(Boolean).join(' ')}
            </p>
          )}
        </div>
      </section>

      {!editingSent && (
        <section className={SECTION_CLASS}>
          <label htmlFor={messageId} className="flex items-baseline gap-2">
            <span className={LABEL_CLASS}>{t('app.quote.message')}</span>
            <span className="text-[13px] text-text-2">
              {t('app.quote.optional')}
            </span>
          </label>
          <Textarea
            id={messageId}
            value={form.message}
            maxLength={QUOTE_FORM_LIMITS.message}
            disabled={disabled}
            onChange={(event) =>
              onChange({ ...form, message: event.target.value })
            }
            className="min-h-24 rounded-lg border-control bg-field text-[15px] shadow-none dark:bg-field"
          />
        </section>
      )}

      {sendFailed && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-[14px] font-medium text-destructive"
        >
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {t('app.quote.sendFailed')}
        </p>
      )}

      <div className="sticky bottom-0 -mx-5 -mb-5 space-y-2 border-t border-edge bg-surface px-5 py-3 sm:static sm:mx-0 sm:mb-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0">
        <p className="flex items-center gap-2 text-[13px] text-text-2 sm:hidden">
          <Mail aria-hidden className="size-4 shrink-0" />
          <span className="min-w-0 truncate">
            {editingSent
              ? t('app.quote.updatedEmail', { name: clientName })
              : t('app.quote.goesTo', { email: recipient })}
          </span>
        </p>
        <div className="flex items-center gap-3">
          {editingSent ? (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={disabled}
              className={OUTLINE_BUTTON_CLASS}
            >
              {t('app.quote.cancel')}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={onDiscard}
              disabled={disabled}
              aria-label={t('app.quote.discard')}
              className={cn(
                OUTLINE_BUTTON_CLASS,
                'w-11 px-0 sm:w-auto sm:px-5',
              )}
            >
              <Trash2 aria-hidden />
              <span className="hidden sm:inline">{t('app.quote.discard')}</span>
            </Button>
          )}
          <p className="ml-auto hidden min-w-0 items-center gap-2 text-[14px] text-text-2 sm:flex">
            <Mail aria-hidden className="size-4 shrink-0" />
            <span className="truncate">
              {editingSent
                ? t('app.quote.updatedEmail', { name: clientName })
                : t('app.quote.goesTo', { email: recipient })}
            </span>
          </p>
          <Button
            type="submit"
            disabled={disabled}
            className={cn(PRIMARY_BUTTON_CLASS, 'flex-1 sm:flex-none')}
          >
            {isSending ? (
              <Loader2 aria-hidden className="animate-spin" />
            ) : (
              <Send aria-hidden />
            )}
            {isSending
              ? t('app.quote.sending')
              : t(editingSent ? 'app.quote.sendUpdate' : 'app.quote.send')}
          </Button>
        </div>
      </div>
    </form>
  );
}
