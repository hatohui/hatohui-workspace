'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Loader2,
  PencilLine,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { QuotePlanDto, QuoteReviewDto } from '@hatohui/models';
import { Button, cn, useToast } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import type { QuoteReviewAdmin } from '@/hooks/useQuoteReviewAdmin';
import {
  formFromPlan,
  paidSoFar,
  quoteProblems,
  toSendDto,
  todayIso,
  type QuoteForm,
} from '@/lib/quote-review';
import { QuoteEditor } from './QuoteEditor';
import {
  QuoteBadge,
  QuoteDraftFailed,
  QuoteDraftLimit,
  QuoteDrafting,
  QuoteNone,
  QuoteSummary,
} from './QuoteStates';

type Source = 'draft' | 'prices' | 'sent';

/** Writing, sending and settling the quote for one accepted order. */
export function QuoteCard({
  review,
  admin,
  clientName,
  money,
  onOpenOrder,
}: {
  review: QuoteReviewDto;
  admin: QuoteReviewAdmin;
  clientName: string;
  money: OrderFormMoney;
  onOpenOrder: () => void;
}) {
  const { t, i18n } = useTranslation('art');
  const toast = useToast();
  const [today] = useState(todayIso);
  const [form, setForm] = useState<QuoteForm | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [showProblems, setShowProblems] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  const sent = review.sentAt != null && !review.agreedAt;
  const editingSent = source === 'sent';

  // A finished draft opens straight into the editor, once.
  if (!form && !review.sentAt && review.state === 'READY' && review.draft) {
    setForm(formFromPlan(review.draft));
    setSource('draft');
  }

  const open = (plan: QuotePlanDto, from: Source) => {
    setForm(formFromPlan(plan));
    setSource(from);
    setShowProblems(false);
    setSendFailed(false);
  };
  const close = () => {
    setForm(null);
    setSource(null);
    setShowProblems(false);
    setSendFailed(false);
  };
  const fail = () => toast.error(t('app.quote.actionFailed'));

  const lockedSteps = review.hasPaidSteps ? review.steps : null;
  const problems = form
    ? quoteProblems(form, editingSent, paidSoFar(review.steps))
    : new Set<never>();

  const send = async () => {
    if (!form) return;
    if (problems.size > 0) {
      setShowProblems(true);
      return;
    }
    setSendFailed(false);
    try {
      await admin.send(toSendDto(form, editingSent));
      close();
    } catch {
      setSendFailed(true);
    }
  };

  const discard = async () => {
    try {
      await admin.discard();
      close();
    } catch {
      fail();
    }
  };

  const draftAgain = async () => {
    try {
      await admin.draftAgain();
      close();
    } catch {
      fail();
    }
  };

  const markAgreed = async () => {
    try {
      await admin.markAgreed();
    } catch {
      fail();
    }
  };

  const badge = review.agreedAt ? (
    <QuoteBadge icon={<Check />} tone="coral">
      {t('app.quote.agreedOn', {
        date: new Date(review.agreedAt).toLocaleDateString(i18n.language, {
          month: 'short',
          day: 'numeric',
        }),
      })}
    </QuoteBadge>
  ) : review.sentAt ? (
    <QuoteBadge icon={<Check />} tone="coral">
      {t('app.quote.sentOn', {
        date: new Date(review.sentAt).toLocaleDateString(i18n.language, {
          month: 'short',
          day: 'numeric',
        }),
      })}
    </QuoteBadge>
  ) : form && source === 'draft' ? (
    <QuoteBadge icon={<Sparkles />}>{t('app.quote.drafted')}</QuoteBadge>
  ) : !form && review.state === 'DRAFTING' ? (
    <QuoteBadge
      icon={<Loader2 className="animate-spin motion-reduce:animate-none" />}
    >
      {t('app.quote.draftingBadge')}
    </QuoteBadge>
  ) : null;

  const body = () => {
    if (review.agreedAt && review.sent) {
      return (
        <div className="space-y-5">
          <QuoteSummary plan={review.sent} money={money} />
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={onOpenOrder}
              className={cn(PRIMARY_BUTTON_CLASS, 'w-full sm:w-auto')}
            >
              <ArrowRight aria-hidden />
              {t('app.quote.openOrder')}
            </Button>
          </div>
        </div>
      );
    }
    if (form) {
      return (
        <QuoteEditor
          form={form}
          breakdown={
            source === 'draft' && review.draft
              ? review.draft.breakdown
              : review.fromPrices.breakdown
          }
          pricesQuote={review.fromPrices.quote}
          sentQuote={editingSent && review.sent ? review.sent.quote : null}
          timing={review.timing}
          clientName={clientName}
          recipient={review.recipient}
          lockedSteps={lockedSteps}
          problems={problems}
          showProblems={showProblems}
          isSending={admin.isSending}
          sendFailed={sendFailed}
          money={money}
          today={today}
          onChange={(next) => {
            setForm(next);
            setSendFailed(false);
          }}
          onDiscard={() => void discard()}
          onCancel={close}
          onSend={() => void send()}
        />
      );
    }
    if (sent && review.sent) {
      const plan = review.sent;
      return (
        <div className="space-y-5">
          <QuoteSummary plan={plan} money={money} />
          <p className="flex items-start gap-2 text-[14px] text-text-2">
            <Clock aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t('app.quote.sentHint', { name: clientName })}
          </p>
          <div className="flex flex-wrap justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => open(plan, 'sent')}
              className={OUTLINE_BUTTON_CLASS}
            >
              <PencilLine aria-hidden />
              {t('app.quote.editQuote')}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void markAgreed()}
              disabled={admin.isAgreeing}
              className={OUTLINE_BUTTON_CLASS}
            >
              {admin.isAgreeing ? (
                <Loader2 aria-hidden className="animate-spin" />
              ) : (
                <Check aria-hidden />
              )}
              {t('app.quote.markAgreed')}
            </Button>
          </div>
        </div>
      );
    }
    const fill = () => open(review.fromPrices, 'prices');
    switch (review.state) {
      case 'DRAFTING':
        return <QuoteDrafting onWriteMyself={fill} />;
      case 'FAILED':
        return (
          <QuoteDraftFailed
            isDrafting={admin.isDrafting}
            onTryAgain={() => void draftAgain()}
            onFill={fill}
          />
        );
      case 'LIMIT':
        return <QuoteDraftLimit limit={review.dailyLimit} onFill={fill} />;
      default:
        return (
          <QuoteNone
            discarded={review.state === 'DISCARDED'}
            isDrafting={admin.isDrafting}
            onDraft={() => void draftAgain()}
            onFill={fill}
          />
        );
    }
  };

  return (
    <section
      aria-labelledby="quote-title"
      className={cn(CARD_CLASS, 'p-5 sm:p-7')}
    >
      <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id="quote-title" className="text-[19px] font-semibold">
          {t('app.quote.title', { name: clientName })}
        </h2>
        <span aria-live="polite">{badge}</span>
      </div>
      {body()}
    </section>
  );
}
