'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionDetailDto, OrderPlanDto } from '@hatohui/models';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { ArtistOrderContactButton } from './ArtistOrderContactButton';

export function ArtistOrderHeader({
  commission,
  plan,
  menu,
  children,
}: {
  commission: CommissionDetailDto;
  plan: OrderPlanDto | undefined;
  menu: ReactNode;
  children?: ReactNode;
}) {
  const { t, i18n } = useTranslation('art');
  const format = useCommissionFormatters();
  const type = format.type(
    commission.commissionTypeKey,
    commission.commissionTypeLabel,
  );

  const price =
    plan?.planned && plan.total > 0
      ? format.money(plan.total, commission.currency)
      : commission.quote != null
        ? format.money(commission.quote, commission.currency)
        : commission.estimateLow != null
          ? format.range(
              commission.estimateLow,
              commission.estimateHigh,
              commission.currency,
            )
          : null;

  const facts = [
    t(`commission.status.${commission.status}`),
    commission.deadline &&
      t('commission.artistOrder.due', {
        date: new Date(commission.deadline).toLocaleDateString(i18n.language, {
          month: 'short',
          day: 'numeric',
        }),
      }),
    price,
  ].filter(Boolean);

  return (
    <header className="-mx-4 border-b border-edge bg-surface px-4 pt-5 pb-1 sm:-mx-6 sm:px-6 md:-mt-6 md:pt-6 lg:-mx-8 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 space-y-1">
          <Link
            href="/app/commissions"
            className="inline-flex min-h-6 items-center text-[13px] text-text-2 underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
          >
            {t('commission.artistOrder.orders')}
          </Link>
          <h1 className="font-serif text-[28px] leading-tight font-semibold break-words sm:text-[32px]">
            {t('commission.artistOrder.title', {
              name: commission.clientName,
              type,
            })}
          </h1>
          <p className="nums text-[15px] text-text-2">{facts.join(' · ')}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ArtistOrderContactButton commission={commission} />
          {menu}
        </div>
      </div>
      {children}
    </header>
  );
}
