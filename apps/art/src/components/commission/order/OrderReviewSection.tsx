'use client';

import type { ReactNode } from 'react';
import { useTranslation } from '@hatohui/i18n';
import { Button } from '@hatohui/ui';
import { CARD_TITLE_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';
import type { OrderReviewRow } from '@/hooks/useOrderReview';

export function OrderReviewSection({
  title,
  rows,
  onEdit,
  renderValue,
}: {
  title: string;
  rows: OrderReviewRow[];
  onEdit: () => void;
  renderValue?: (row: OrderReviewRow) => ReactNode;
}) {
  const { t } = useTranslation('art');

  return (
    <section className="space-y-3 py-5 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <h3 className={CARD_TITLE_CLASS}>{title}</h3>
        <Button
          type="button"
          variant="ghost"
          aria-label={t('commission.order.editSection', { section: title })}
          className={`${QUIET_BUTTON_CLASS} -mr-3`}
          onClick={onEdit}
        >
          {t('commission.order.edit')}
        </Button>
      </div>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-[15px] sm:grid-cols-[9rem_minmax(0,1fr)]">
        {rows.map((row) => (
          <div key={row.key} className="contents">
            <dt className="text-text-2">{row.label}</dt>
            <dd className="mb-1.5 break-words whitespace-pre-line sm:mb-0">
              {renderValue?.(row) ?? row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
