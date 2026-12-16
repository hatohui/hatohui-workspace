'use client';

import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionDetailDto } from '@hatohui/models';
import { RichTextView, cn } from '@hatohui/ui';
import { CommissionAnswers } from '@/components/commission/CommissionAnswers';
import { ReferenceThumbnail } from '@/components/commission/ReferenceThumbnail';
import { TermsAgreedRow } from '@/components/terms/TermsAgreedSheet';
import { CARD_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';
import { EMAIL_CONTACT_PLATFORM } from '@/constants/commission';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';

const FACT_COUNT = 3;

type Answer = CommissionDetailDto['answers'][number];

export function OrderRequestCard({
  commission,
}: {
  commission: CommissionDetailDto;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const [open, setOpen] = useState(false);
  const moreId = useId();

  const factOf = (answer: Answer) => {
    if (answer.choices.length > 0)
      return answer.choices.map((choice) => choice.label).join(', ');
    if (answer.number != null) return String(answer.number);
    if (answer.date) return format.date(answer.date);
    return null;
  };
  const facts = commission.answers
    .map((answer) => ({ answer, value: factOf(answer) }))
    .filter((fact): fact is { answer: Answer; value: string } =>
      Boolean(fact.value),
    )
    .slice(0, FACT_COUNT);

  const contact =
    commission.contactPlatform &&
    commission.contactPlatform !== EMAIL_CONTACT_PLATFORM &&
    commission.contactValue
      ? `${commission.contactPlatform} · ${commission.contactValue}`
      : null;

  return (
    <section
      aria-labelledby="order-request-title"
      className={cn(CARD_CLASS, 'px-5 py-5 sm:px-6')}
    >
      <h2
        id="order-request-title"
        className="text-[13px] font-semibold text-text-2"
      >
        {t('commission.artistOrder.request.title', {
          name: commission.clientName,
        })}
      </h2>
      <RichTextView
        value={commission.idea}
        className="mt-2 line-clamp-6 text-[15px]"
      />
      {facts.length > 0 && (
        <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
          {facts.map(({ answer, value }) => (
            <div key={answer.fieldId} className="min-w-0">
              <dt className="text-[13px] text-text-2">{answer.label}</dt>
              <dd className="nums max-w-56 truncate text-[15px] font-semibold">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {open && (
        <div id={moreId} className="mt-5 space-y-5 border-t border-edge pt-5">
          <CommissionAnswers commission={commission} />
          {commission.referenceAssets.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-[15px] font-semibold">
                {t('commission.artistOrder.request.references')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {commission.referenceAssets.map((url) => (
                  <ReferenceThumbnail key={url} url={url} />
                ))}
              </div>
            </div>
          )}
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-[15px] sm:grid-cols-[12rem_minmax(0,1fr)]">
            {commission.deadline && (
              <div className="contents">
                <dt className="text-text-2">
                  {t('commission.artistOrder.request.deadline')}
                </dt>
                <dd className="nums">{format.date(commission.deadline)}</dd>
              </div>
            )}
            <div className="contents">
              <dt className="text-text-2">
                {t('commission.artistOrder.request.email')}
              </dt>
              <dd className="break-all">{commission.clientEmail}</dd>
            </div>
            {contact && (
              <div className="contents">
                <dt className="text-text-2">
                  {t('commission.artistOrder.request.contact')}
                </dt>
                <dd className="break-all">{contact}</dd>
              </div>
            )}
            <div className="contents">
              <dt className="text-text-2">
                {t('commission.artistOrder.request.sent')}
              </dt>
              <dd className="nums">{format.dateTime(commission.createdAt)}</dd>
            </div>
          </dl>
          {commission.terms && (
            <div className="border-t border-edge pt-1.5 sm:max-w-md">
              <TermsAgreedRow
                terms={commission.terms}
                viewer={{ kind: 'artist', clientName: commission.clientName }}
              />
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? moreId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          QUIET_BUTTON_CLASS,
          '-ml-3 mt-3 inline-flex items-center gap-1.5',
        )}
      >
        {t(
          open
            ? 'commission.artistOrder.request.less'
            : 'commission.artistOrder.request.more',
        )}
        <ChevronDown
          aria-hidden
          className={cn('size-4 transition-transform', open && 'rotate-180')}
        />
      </button>
    </section>
  );
}
