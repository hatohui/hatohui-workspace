'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionPublicDetailDto } from '@hatohui/models';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { QUEUE_ROUTE } from '@/constants/queue';
import { currentStageOfPlan } from '@/lib/client-order';

export function ClientOrderHeader({
  commission,
}: {
  commission: CommissionPublicDetailDto;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const stage = currentStageOfPlan(commission.plan);

  const facts = commission.deliveredAt
    ? [
        t('orders.deliveredAt', {
          date: format.shortDate(commission.deliveredAt),
        }),
      ]
    : [
        stage && t('orders.page.stageNow', { stage: stage.label }),
        commission.queue &&
          t('queue.mine.inLine', {
            count: commission.queue.position,
            ordinal: true,
          }),
      ].filter((fact): fact is string => Boolean(fact));

  return (
    <header className="space-y-1">
      <Link
        href={QUEUE_ROUTE}
        className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-[15px] text-text-2 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t('orders.backToQueue')}
      </Link>
      <p className="text-[15px] text-text-2">
        {t('orders.greeting', { name: commission.clientName })}
      </p>
      <h1 className="font-serif text-[34px] leading-tight font-semibold break-words sm:text-[40px]">
        {format.type(
          commission.commissionTypeKey,
          commission.commissionTypeLabel,
        )}
      </h1>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[15px] text-text-2">
        <span className="nums rounded-md bg-sunken px-2.5 py-1 text-[13px] font-semibold tracking-[0.12em] text-foreground">
          {commission.publicCode}
        </span>
        {facts.length > 0 && <span className="nums">{facts.join(' · ')}</span>}
      </p>
    </header>
  );
}
