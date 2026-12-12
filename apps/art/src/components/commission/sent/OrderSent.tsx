'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { useOrderSent } from '@/hooks/useOrderSent';
import { GALLERY_ROUTE } from '@/constants/navigation';
import { OrderSentAccountCard } from './OrderSentAccountCard';
import { OrderSentSteps } from './OrderSentSteps';

export function OrderSent({
  order,
}: {
  order: ReturnType<typeof useCommissionOrder>;
}) {
  const { t } = useTranslation('art');
  const sent = useOrderSent(order);

  return (
    <div className="mx-auto max-w-[720px] space-y-8 px-4 py-10 sm:px-6 sm:py-16">
      <div
        role="status"
        className="flex flex-col items-start gap-5 sm:flex-row sm:gap-7"
      >
        {sent.picture && (
          <div className="relative aspect-[4/5] w-[72px] shrink-0 overflow-hidden rounded-lg bg-sunken sm:w-24">
            <Image
              src={sent.picture.thumbnailUrl ?? sent.picture.publicUrl}
              alt=""
              fill
              sizes="96px"
              className="object-cover"
            />
          </div>
        )}
        <div className="space-y-2">
          <h1 className="font-serif text-[34px] leading-tight font-semibold sm:text-[44px]">
            {sent.title}
          </h1>
          <p className="text-[17px] text-text-2">{t('commission.sent.lead')}</p>
        </div>
      </div>
      <OrderSentAccountCard
        email={sent.email}
        accessCode={sent.accessCode}
        orderHref={sent.orderHref}
        isSignedIn={sent.isSignedIn}
      />
      <OrderSentSteps />
      <div className="flex flex-col gap-3 border-t border-edge pt-6 sm:flex-row sm:items-center sm:justify-between">
        {sent.request && (
          <p className="nums text-[13px] text-text-2">{sent.request}</p>
        )}
        <Link
          href={GALLERY_ROUTE}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg text-[15px] font-semibold focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {t('commission.sent.browse')}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
