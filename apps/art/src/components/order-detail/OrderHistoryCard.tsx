'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { OrderPaymentDto } from '@hatohui/models';
import {
  Button,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  cn,
} from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import type { OrderHistoryEntry } from '@/lib/order-detail';

export function OrderHistoryCard({
  entries,
  currency,
}: {
  entries: OrderHistoryEntry[];
  currency: string;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const [open, setOpen] = useState(false);

  const paymentName = (payment: OrderPaymentDto) =>
    t('commission.artistOrder.payments.step', {
      amount:
        payment.mode === 'PERCENT'
          ? `${payment.value}%`
          : format.money(payment.amount, currency),
      stage: payment.stageLabel ?? t('commission.artistOrder.strip.delivery'),
    });

  const textOf = (entry: OrderHistoryEntry) => {
    if (entry.kind === 'status')
      return t('commission.artistOrder.history.status', {
        status: t(`commission.status.${entry.status}`),
      });
    if (entry.kind === 'stage')
      return t('commission.artistOrder.history.stage', { label: entry.label });
    return t('commission.artistOrder.history.payment', {
      step: paymentName(entry.payment),
    });
  };

  const noteOf = (entry: OrderHistoryEntry) =>
    entry.kind === 'status'
      ? entry.note
      : entry.kind === 'payment'
        ? entry.payment.note
        : null;

  return (
    <section
      className={cn(
        CARD_CLASS,
        'flex items-center gap-3 py-2.5 pr-2.5 pl-5 sm:pl-6',
      )}
    >
      <h2 className="flex-1 text-[15px] font-semibold">
        {t('commission.artistOrder.history.title')}
      </h2>
      <p className="nums text-[13px] text-text-2">
        {t('commission.artistOrder.history.count', { count: entries.length })}
      </p>
      <Button
        variant="outline"
        size="icon"
        disabled={entries.length === 0}
        onClick={() => setOpen(true)}
        aria-label={t('commission.artistOrder.history.open')}
        className="size-11 shrink-0 rounded-lg border-control bg-field shadow-none"
      >
        <ChevronRight aria-hidden className="size-5" />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent closeLabel={t('commission.artistOrder.close')}>
          <SheetHeader>
            <SheetTitle>{t('commission.artistOrder.history.title')}</SheetTitle>
          </SheetHeader>
          <SheetBody>
            <ol className="space-y-4">
              {entries.map((entry) => {
                const note = noteOf(entry);
                return (
                  <li key={`${entry.kind}-${entry.id}`} className="space-y-0.5">
                    <p className="text-[15px]">{textOf(entry)}</p>
                    {note && <p className="text-[15px] text-text-2">{note}</p>}
                    <p className="nums text-[13px] text-text-2">
                      {format.dateTime(entry.at)}
                    </p>
                  </li>
                );
              })}
            </ol>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </section>
  );
}
