'use client';

import { useId, useRef, useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import { Button, ErrorState, Skeleton, Switch, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  PRIMARY_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import {
  SETUP_TEMPLATES,
  formPrice,
  pricedQuestions,
  setupDoc,
  type BuilderDoc,
  type SetupTemplate,
} from '@/lib/order-form-builder';
import { OrderFormNumberBox } from './OrderFormNumberBox';

type Step = 'start' | 'prices' | 'publish';
const STEPS: readonly Step[] = ['start', 'prices', 'publish'];

/** About how long a client takes per question, for the publish step. */
const SECONDS_PER_QUESTION = 20;

/** A type's first form in three steps: where to start, prices, publish. */
export function OrderFormSetup({
  typeName,
  base,
  isLoading,
  isError,
  onRetry,
  money,
  isSaving,
  failed,
  onCancel,
  onFinish,
}: {
  typeName: string;
  base: BuilderDoc | null;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  money: OrderFormMoney;
  isSaving: boolean;
  failed: boolean;
  onCancel: () => void;
  onFinish: (doc: BuilderDoc, publish: boolean) => void;
}) {
  const { t, i18n } = useTranslation('art');
  const headingId = useId();
  const baseId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>('start');
  const [template, setTemplate] = useState<SetupTemplate>('current');
  const [basePrice, setBasePrice] = useState<number | null>(null);
  const [dropped, setDropped] = useState<string[]>([]);

  if (isError) {
    return (
      <ErrorState
        message={t('app.orderForms.setup.loadFailed')}
        retry={{ label: t('app.orderForms.retry'), onClick: onRetry }}
      />
    );
  }
  if (isLoading || !base) {
    return (
      <div aria-busy className={cn(CARD_CLASS, 'max-w-2xl space-y-4 p-6')}>
        <Skeleton className="h-2 w-full" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }

  const started = setupDoc(base, template);
  const doc: BuilderDoc = {
    ...started,
    basePrice: basePrice ?? started.basePrice,
    fields: started.fields.filter((field) => !dropped.includes(field.key)),
  };
  const priced = pricedQuestions(started);
  const price = formPrice(doc);
  const questions = doc.fields.filter((field) => field.kind !== 'CONTACT');
  const minutes = Math.max(
    1,
    Math.round((questions.length * SECONDS_PER_QUESTION) / 60),
  );
  const index = STEPS.indexOf(step);
  const list = new Intl.ListFormat(i18n.language, { type: 'conjunction' });
  const describe = (item: SetupTemplate) => {
    const fields = setupDoc(base, item).fields;
    const asked = fields.filter((field) => !field.systemKey);
    if (asked.length === 0) {
      return t('app.orderForms.setup.templates.blank.body', {
        count: fields.length,
      });
    }
    const labels = list.format(
      asked.map((field) => field.label.trim() || t('app.orderForms.untitled')),
    );
    return item === 'current'
      ? t('app.orderForms.setup.templates.current.body', { questions: labels })
      : t('app.orderForms.setup.templates.simple.body', { questions: labels });
  };

  const go = (next: Step) => {
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  return (
    <section
      aria-labelledby={headingId}
      className={cn(CARD_CLASS, 'max-w-2xl space-y-5 p-5 sm:p-6')}
    >
      <div className="space-y-2">
        <p className="nums text-[13px] text-text-2">
          {t('app.orderForms.setup.step', {
            number: index + 1,
            count: STEPS.length,
            name: t(`app.orderForms.setup.steps.${step}`),
          })}
        </p>
        <div className="grid grid-cols-3 gap-1" aria-hidden>
          {STEPS.map((item, at) => (
            <span
              key={item}
              className={cn(
                'h-1 rounded-full',
                at <= index ? 'bg-primary' : 'bg-meter-off',
              )}
            />
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="font-serif text-2xl outline-none"
        >
          {step === 'start'
            ? t('app.orderForms.setup.startTitle', { type: typeName })
            : step === 'prices'
              ? t('app.orderForms.setup.pricesTitle')
              : t('app.orderForms.setup.publishTitle')}
        </h2>
        <p className="text-[15px] text-text-2">
          {step === 'start'
            ? t('app.orderForms.setup.startBody')
            : step === 'prices'
              ? t('app.orderForms.setup.pricesBody')
              : t('app.orderForms.setup.publishBody')}
        </p>
      </div>

      {step === 'start' && (
        <fieldset className="divide-y divide-edge">
          <legend className="sr-only">
            {t('app.orderForms.setup.startTitle', { type: typeName })}
          </legend>
          {SETUP_TEMPLATES.map((item) => (
            <label
              key={item}
              className="flex min-h-14 cursor-pointer items-start gap-3 py-3"
            >
              <input
                type="radio"
                name={`${headingId}-template`}
                value={item}
                checked={template === item}
                onChange={() => {
                  setTemplate(item);
                  setDropped([]);
                }}
                className="mt-1 size-4 accent-primary"
              />
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-semibold">
                  {t(`app.orderForms.setup.templates.${item}.title`)}
                  {item === 'current' && (
                    <span className="text-[13px] font-normal text-accent-foreground">
                      {t('app.orderForms.setup.recommended')}
                    </span>
                  )}
                </span>
                <span className="block text-[14px] text-text-2">
                  {describe(item)}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {step === 'prices' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor={baseId} className="text-[15px] font-semibold">
              {t('app.orderForms.panel.startingPrice')}
              <span className="block text-[13px] font-normal text-text-2">
                {t('app.orderForms.setup.startingHint', { type: typeName })}
              </span>
            </label>
            <OrderFormNumberBox
              id={baseId}
              value={doc.basePrice || null}
              placeholder="0"
              parse={money.parse}
              format={money.toInput}
              prefix={money.symbol}
              label={t('app.orderForms.panel.startingPrice')}
              onChange={(cents) => setBasePrice(cents ?? 0)}
              className="w-32"
            />
          </div>
          {priced.length > 0 && (
            <div>
              <p className="text-[13px] font-medium text-text-2">
                {t('app.orderForms.setup.addsTo')}
              </p>
              <ul className="divide-y divide-edge">
                {priced.map(({ field, span }) => {
                  const on = !dropped.includes(field.key);
                  return (
                    <li key={field.key}>
                      <label className="flex min-h-12 cursor-pointer items-center gap-3 py-1.5 text-[15px]">
                        <span
                          className={cn(
                            'min-w-0 flex-1 truncate',
                            !on && 'text-text-2',
                          )}
                        >
                          {field.label}
                        </span>
                        <span
                          className={cn(
                            'nums shrink-0 text-[14px]',
                            on ? 'text-foreground' : 'text-text-2',
                          )}
                        >
                          {money.span(span)}
                        </span>
                        <Switch
                          checked={on}
                          aria-label={t('app.orderForms.setup.keep', {
                            label: field.label,
                          })}
                          onCheckedChange={(checked) =>
                            setDropped((keys) =>
                              checked
                                ? keys.filter((key) => key !== field.key)
                                : [...keys, field.key],
                            )
                          }
                        />
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {step === 'publish' && (
        <div className="space-y-1">
          <p className="text-[13px] text-text-2">
            {t('app.orderForms.setup.clientsPay')}
          </p>
          <p className="nums text-3xl font-semibold">
            {money.total(price.low, price.high)}
          </p>
          <p className="nums text-[14px] text-text-2">
            {t('app.orderForms.setup.length', {
              count: questions.length,
              minutes,
            })}
          </p>
        </div>
      )}

      {failed && (
        <p role="alert" className="text-[15px] text-destructive">
          {t('app.orderForms.setup.failed')}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          disabled={isSaving}
          onClick={() => (index === 0 ? onCancel() : go(STEPS[index - 1]))}
          className={QUIET_BUTTON_CLASS}
        >
          {index === 0
            ? t('app.orderForms.setup.cancel')
            : t('app.orderForms.setup.back')}
        </Button>
        {step === 'publish' && (
          <Button
            type="button"
            variant="ghost"
            disabled={isSaving}
            onClick={() => onFinish(doc, false)}
            className={QUIET_BUTTON_CLASS}
          >
            {t('app.orderForms.setup.fineTune')}
          </Button>
        )}
        <Button
          type="button"
          disabled={isSaving}
          onClick={() =>
            step === 'publish' ? onFinish(doc, true) : go(STEPS[index + 1])
          }
          className={PRIMARY_BUTTON_CLASS}
        >
          {step === 'publish'
            ? isSaving
              ? t('app.orderForms.setup.publishing')
              : t('app.orderForms.setup.publish')
            : t('app.orderForms.setup.continue')}
        </Button>
      </div>
    </section>
  );
}
