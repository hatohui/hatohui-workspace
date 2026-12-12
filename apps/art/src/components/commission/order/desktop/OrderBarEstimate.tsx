'use client';

import { ChevronUp } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Popover, PopoverContent, PopoverTrigger, cn } from '@hatohui/ui';
import { POPOVER_CLASS } from '@/constants/ui';
import type { useOrderSummary } from '@/hooks/useOrderSummary';
import { OrderSummaryLines } from '../OrderSummaryLines';

export function OrderBarEstimate({
  summary,
}: {
  summary: ReturnType<typeof useOrderSummary>;
}) {
  const { t } = useTranslation('art');

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t('commission.order.showSummary')}
          className="flex min-h-11 shrink-0 cursor-pointer items-end gap-1.5 rounded-lg text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span>
            <span className="block text-[13px] text-text-2">
              {summary.totalLabel}
            </span>
            <span className="nums block text-[26px] leading-tight font-semibold">
              {summary.total ?? '–'}
            </span>
          </span>
          <ChevronUp className="mb-2 size-4 text-text-2" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={16}
        className={cn(POPOVER_CLASS, 'w-80 p-5')}
      >
        <OrderSummaryLines summary={summary} />
      </PopoverContent>
    </Popover>
  );
}
