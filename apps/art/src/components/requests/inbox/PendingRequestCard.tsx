'use client';

import Link from 'next/link';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import type { RequestFacts } from '@/hooks/useRequestFacts';
import { RequestDecision } from './RequestDecision';
import { RequestReference } from './RequestReference';

export function PendingRequestCard({
  facts,
  disabled,
  onAccept,
  onDecline,
}: {
  facts: RequestFacts;
  disabled: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <article
      className={cn(
        CARD_CLASS,
        'relative flex flex-col gap-4 p-4 transition-colors focus-within:ring-[3px] focus-within:ring-ring/40 hover:bg-card-hover sm:p-5',
      )}
    >
      <div className="flex gap-4 sm:gap-5">
        <RequestReference
          url={facts.reference}
          className="size-24 sm:h-40 sm:w-[120px]"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h3 className="min-w-0 truncate text-[17px] font-semibold">
              <Link
                href={facts.href}
                className="outline-none after:absolute after:inset-0 after:rounded-xl"
              >
                {facts.name}
              </Link>
            </h3>
            {facts.rush && <RushPill />}
            <span className="nums ml-auto shrink-0 pt-0.5 text-[13px] text-text-2">
              {facts.sentAgo}
            </span>
          </div>
          <p className="mt-0.5 hidden truncate text-[14px] text-text-2 sm:block">
            {facts.contact}
          </p>
          <p className="mt-1 truncate text-[14px] font-semibold">
            {facts.summary}
          </p>
          <p className="mt-1 line-clamp-2 text-[15px] text-text-2 sm:line-clamp-1">
            {facts.idea}
          </p>
          <PriceLine facts={facts} className="mt-2 sm:hidden" />
          <div className="mt-3 hidden items-center gap-3 sm:flex">
            <PriceLine facts={facts} />
            <RequestDecision
              name={facts.name}
              disabled={disabled}
              onAccept={onAccept}
              onDecline={onDecline}
              className="ml-auto"
            />
          </div>
        </div>
      </div>
      <RequestDecision
        name={facts.name}
        disabled={disabled}
        onAccept={onAccept}
        onDecline={onDecline}
        className="sm:hidden"
      />
    </article>
  );
}

export function RushPill() {
  const { t } = useTranslation('art');
  return (
    <span className="shrink-0 rounded-full bg-tint-coral px-2 py-0.5 text-[12px] font-semibold text-tint-coral-foreground">
      {t('app.inbox.card.rush')}
    </span>
  );
}

export function PriceLine({
  facts,
  className,
}: {
  facts: RequestFacts;
  className?: string;
}) {
  return (
    <p className={cn('flex min-w-0 items-baseline gap-2.5', className)}>
      <span className="nums text-[17px] font-semibold">{facts.price}</span>
      <span
        className={cn(
          'nums truncate text-[14px]',
          facts.isUrgent ? 'text-accent-foreground' : 'text-text-2',
        )}
      >
        {facts.deadline}
      </span>
    </p>
  );
}
