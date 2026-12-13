'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import type { RequestFacts } from '@/hooks/useRequestFacts';
import { RequestReference } from './RequestReference';

/// One line per request, for the accepted and declined piles and for
/// ordering by hand.
export function InboxRow({
  facts,
  status,
  action,
  handle,
  className,
}: {
  facts: RequestFacts;
  status: ReactNode;
  action?: ReactNode;
  handle?: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        CARD_CLASS,
        'relative flex items-center gap-3 p-3 transition-colors focus-within:ring-[3px] focus-within:ring-ring/40 hover:bg-card-hover sm:gap-4 sm:pr-4',
        className,
      )}
    >
      {handle}
      <RequestReference
        url={facts.reference}
        className="size-14"
        showHost={false}
      />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold">
          <Link
            href={facts.href}
            className="outline-none after:absolute after:inset-0 after:rounded-xl"
          >
            {facts.name}
          </Link>
        </h3>
        <p className="truncate text-[14px] text-text-2">{facts.summary}</p>
        <div className="mt-1 sm:hidden">{status}</div>
      </div>
      <div className="hidden shrink-0 sm:block">{status}</div>
      {action && <div className="relative z-10 shrink-0">{action}</div>}
    </article>
  );
}

export function StatusPill({
  children,
  tone = 'muted',
}: {
  children: ReactNode;
  tone?: 'muted' | 'coral';
}) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2.5 py-1 text-[13px] font-semibold',
        tone === 'coral'
          ? 'bg-tint-coral text-tint-coral-foreground'
          : 'bg-sunken text-text-2',
      )}
    >
      {children}
    </span>
  );
}
