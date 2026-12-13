'use client';

import type { ReactNode } from 'react';
import {
  CircleAlert,
  Clock,
  Loader2,
  PencilLine,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { QuotePlanDto } from '@hatohui/models';
import { Button, Skeleton, cn } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import { DELIVERY_KEY, formatDay, paymentAmounts } from '@/lib/quote-review';
import { usePaymentNames } from './usePaymentNames';

/** A small pill beside the card's title. */
export function QuoteBadge({
  icon,
  children,
  tone = 'muted',
}: {
  icon: ReactNode;
  children: ReactNode;
  tone?: 'muted' | 'coral';
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-medium [&_svg]:size-3.5',
        tone === 'coral'
          ? 'bg-tint-coral text-tint-coral-foreground'
          : 'border border-edge bg-sunken text-text-2',
      )}
    >
      {icon}
      {children}
    </span>
  );
}

function CenteredState({
  icon,
  tone,
  title,
  body,
  children,
}: {
  icon: ReactNode;
  tone: 'coral' | 'muted';
  title: string;
  body?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <span
        aria-hidden
        className={cn(
          'mb-2 flex size-12 items-center justify-center rounded-full [&_svg]:size-5',
          tone === 'coral'
            ? 'bg-tint-coral text-tint-coral-foreground'
            : 'bg-sunken text-text-2',
        )}
      >
        {icon}
      </span>
      <p className="text-[17px] font-semibold">{title}</p>
      {body && <p className="text-[15px] text-text-2">{body}</p>}
      <div className="mt-3 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

function FillButton({ onFill }: { onFill: () => void }) {
  const { t } = useTranslation('art');
  return (
    <Button type="button" onClick={onFill} className={PRIMARY_BUTTON_CLASS}>
      <PencilLine aria-hidden />
      {t('app.quote.fillFromPrices')}
    </Button>
  );
}

export function QuoteDrafting({
  onWriteMyself,
}: {
  onWriteMyself: () => void;
}) {
  const { t } = useTranslation('art');
  return (
    <div className="space-y-5">
      <div aria-hidden className="space-y-3">
        <Skeleton className="h-3 w-14 rounded" />
        <Skeleton className="h-12 w-44 rounded-lg" />
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-3 w-14 rounded" />
        <Skeleton className="h-11 rounded-lg" />
        <Skeleton className="h-11 rounded-lg" />
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={onWriteMyself}
        className={OUTLINE_BUTTON_CLASS}
      >
        <PencilLine aria-hidden />
        {t('app.quote.writeMyself')}
      </Button>
    </div>
  );
}

export function QuoteDraftFailed({
  isDrafting,
  onTryAgain,
  onFill,
}: {
  isDrafting: boolean;
  onTryAgain: () => void;
  onFill: () => void;
}) {
  const { t } = useTranslation('art');
  return (
    <CenteredState
      icon={<CircleAlert />}
      tone="coral"
      title={t('app.quote.failedTitle')}
      body={t('app.quote.failedBody')}
    >
      <Button
        type="button"
        variant="outline"
        onClick={onTryAgain}
        disabled={isDrafting}
        className={OUTLINE_BUTTON_CLASS}
      >
        {isDrafting ? (
          <Loader2 aria-hidden className="animate-spin" />
        ) : (
          <RefreshCw aria-hidden />
        )}
        {t('app.quote.tryAgain')}
      </Button>
      <FillButton onFill={onFill} />
    </CenteredState>
  );
}

export function QuoteDraftLimit({
  limit,
  onFill,
}: {
  limit: number;
  onFill: () => void;
}) {
  const { t } = useTranslation('art');
  return (
    <CenteredState
      icon={<Clock />}
      tone="muted"
      title={t('app.quote.limitTitle', { count: limit })}
      body={t('app.quote.limitBody')}
    >
      <FillButton onFill={onFill} />
    </CenteredState>
  );
}

export function QuoteNone({
  discarded,
  isDrafting,
  onDraft,
  onFill,
}: {
  discarded: boolean;
  isDrafting: boolean;
  onDraft: () => void;
  onFill: () => void;
}) {
  const { t } = useTranslation('art');
  return (
    <CenteredState
      icon={<Sparkles />}
      tone="muted"
      title={t('app.quote.noneTitle')}
    >
      <Button
        type="button"
        variant="outline"
        onClick={onDraft}
        disabled={isDrafting}
        className={OUTLINE_BUTTON_CLASS}
      >
        {isDrafting ? (
          <Loader2 aria-hidden className="animate-spin" />
        ) : (
          <Sparkles aria-hidden />
        )}
        {t(discarded ? 'app.quote.draftAgain' : 'app.quote.draftForMe')}
      </Button>
      <FillButton onFill={onFill} />
    </CenteredState>
  );
}

/** Price, the first payment and the finish date of a quote that went out. */
export function QuoteSummary({
  plan,
  money,
}: {
  plan: QuotePlanDto;
  money: OrderFormMoney;
}) {
  const { t, i18n } = useTranslation('art');
  const names = usePaymentNames();
  const first = plan.payments[0];
  const amount = first
    ? paymentAmounts(
        plan.payments.map((payment, index) => ({
          ...payment,
          id: String(index),
          label: payment.label ?? '',
        })),
        plan.quote,
      )[0]
    : null;
  const stageIndex = first
    ? plan.stages.findIndex((stage) => stage.key === first.stageKey)
    : -1;
  const stage =
    !first || first.stageKey === DELIVERY_KEY || stageIndex < 0
      ? t('app.quote.delivery')
      : plan.stages[stageIndex].label;

  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3">
      <div>
        <dt className="text-[13px] text-text-2">{t('app.quote.price')}</dt>
        <dd className="nums text-[15px] font-semibold">
          {money.money(plan.quote)}
        </dd>
      </div>
      {first && amount != null && (
        <div className="min-w-0">
          <dt className="text-[13px] text-text-2">
            {names.of(first, 0, plan.payments.length)}
          </dt>
          <dd className="nums text-[15px] font-semibold">
            {t('app.quote.amountBefore', {
              amount: money.money(amount),
              stage,
            })}
          </dd>
        </div>
      )}
      {plan.deadline && (
        <div>
          <dt className="text-[13px] text-text-2">
            {t('app.quote.finishedBy')}
          </dt>
          <dd className="nums text-[15px] font-semibold">
            {formatDay(plan.deadline, i18n.language, false)}
          </dd>
        </div>
      )}
    </dl>
  );
}
