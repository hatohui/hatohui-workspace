'use client';

import { useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@hatohui/ui';
import type { useCommissionSteps } from '@/hooks/useCommissionSteps';
import type { useOrderSummary } from '@/hooks/useOrderSummary';
import { OrderSummaryLines } from './OrderSummaryLines';
import { OrderStepActions } from './OrderStepActions';

export function OrderPhoneBar({
  summary,
  steps,
  isSending,
}: {
  summary: ReturnType<typeof useOrderSummary>;
  steps: ReturnType<typeof useCommissionSteps>;
  isSending: boolean;
}) {
  const { t } = useTranslation('art');
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-edge bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-raised lg:hidden">
      <button
        type="button"
        aria-label={t('commission.order.showSummary')}
        onClick={() => setIsOpen(true)}
        className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg pr-1 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span>
          <span className="block text-xs text-text-2">
            {summary.totalLabel}
          </span>
          <span className="nums block text-xl leading-tight font-semibold">
            {summary.total ?? '–'}
          </span>
        </span>
        <ChevronUp className="size-4 text-text-2" aria-hidden />
      </button>
      <OrderStepActions
        steps={steps}
        isSending={isSending}
        compactBack
        className="flex-1"
      />
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent
          side="bottom"
          closeLabel={t('gallery.tagPanel.close')}
          className="border-0 bg-surface"
          aria-describedby={undefined}
        >
          <SheetHeader className="border-0 px-5 pt-5 pb-0">
            <SheetTitle className="font-sans text-[15px] font-semibold">
              {t('commission.order.summary')}
            </SheetTitle>
          </SheetHeader>
          <SheetBody className="px-5 pb-8">
            <OrderSummaryLines summary={summary} />
          </SheetBody>
        </SheetContent>
      </Sheet>
    </div>
  );
}
