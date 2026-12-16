'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CalendarDays, List } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import type { CommissionOpeningDto } from '@hatohui/models';
import { CARD_CLASS, OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { GALLERY_ROUTE, QUEUE_ROUTE } from '@/constants/navigation';
import { useOpeningText } from '@/hooks/useOpeningText';
import { CommissionFollowForm } from './CommissionFollowForm';

/** What a client sees at /commission while no window is taking requests. */
export function CommissionClosedPage({
  artistId,
  opening,
  coverUrl,
}: {
  artistId: string;
  opening: CommissionOpeningDto | undefined;
  coverUrl: string | null;
}) {
  const { t } = useTranslation('art');
  const text = useOpeningText();
  const next =
    opening?.status === 'SCHEDULED' && opening.scheduledAt
      ? opening.scheduledAt
      : null;
  const lastOpen =
    !next && opening?.status === 'CLOSED' && opening.closedAt
      ? opening.closedAt
      : null;

  return (
    <div className="mx-auto max-w-[560px] px-4 pt-8 pb-12 sm:px-6 sm:pt-10">
      <article className={cn(CARD_CLASS, 'overflow-hidden')}>
        <div
          aria-hidden
          className="relative h-32 bg-linear-to-br from-primary/70 via-tint-coral to-sunken sm:h-36"
        >
          {coverUrl && (
            <Image
              src={coverUrl}
              alt=""
              fill
              sizes="(min-width: 640px) 560px, 100vw"
              className="object-cover"
              priority
            />
          )}
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div className="space-y-2">
            <h1 className="font-serif text-[32px] leading-tight sm:text-[38px]">
              {t('commission.closed.title')}
            </h1>
            <p className="text-[15px] leading-relaxed text-text-2">
              {t('commission.closed.body')}
            </p>
            {lastOpen && (
              <p className="nums text-[14px] text-text-2">
                {t('commission.closed.lastOpen', { date: text.day(lastOpen) })}
              </p>
            )}
          </div>
          {next && (
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-tint-coral text-tint-coral-foreground">
                <CalendarDays aria-hidden className="size-5" />
              </span>
              <p>
                <span className="block text-[12px] font-semibold tracking-wide text-accent-foreground uppercase">
                  {t('commission.closed.nextOpening')}
                </span>
                <span className="nums block text-[18px] font-semibold">
                  {text.when(next)}
                </span>
              </p>
            </div>
          )}
          <div className="border-t border-edge pt-5">
            <CommissionFollowForm artistId={artistId} />
          </div>
        </div>
      </article>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={QUEUE_ROUTE}
          className={cn(
            OUTLINE_BUTTON_CLASS,
            'inline-flex items-center justify-center gap-2 border focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
          )}
        >
          <List aria-hidden className="size-4" />
          {t('commission.closed.seeQueue')}
        </Link>
        <Link
          href={GALLERY_ROUTE}
          className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-md text-[15px] font-semibold text-accent-foreground underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:self-auto"
        >
          {t('commission.closed.browseArt')}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </div>
  );
}
