'use client';

import { useTranslation } from '@hatohui/i18n';
import type { useOrderSummary } from '@/hooks/useOrderSummary';

export function OrderSummaryLines({
  summary,
}: {
  summary: ReturnType<typeof useOrderSummary>;
}) {
  const { t } = useTranslation('art');

  if (!summary.title) {
    return (
      <p className="text-[15px] text-text-2">{t('commission.order.noType')}</p>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[15px] font-semibold">{summary.title}</p>
        {summary.subtitle && (
          <p className="text-[13px] text-text-2">{summary.subtitle}</p>
        )}
      </div>
      {summary.lines.length > 0 && (
        <dl className="space-y-2 text-[15px]">
          {summary.lines.map((line) => (
            <div key={line.key} className="flex justify-between gap-4">
              <dt>{line.label}</dt>
              <dd className="nums shrink-0">{line.price}</dd>
            </div>
          ))}
        </dl>
      )}
      {summary.total && (
        <div className="flex items-baseline justify-between gap-4 border-t border-edge pt-4">
          <p className="text-[15px] font-semibold">{summary.totalLabel}</p>
          <p className="nums text-[28px] leading-none font-semibold">
            {summary.total}
          </p>
        </div>
      )}
    </div>
  );
}
