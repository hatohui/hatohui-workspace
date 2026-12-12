'use client';

import type { CommissionOpeningDto } from '@hatohui/models';
import { useTranslation } from '@hatohui/i18n';

export function OrderHero({
  opening,
}: {
  opening: CommissionOpeningDto | undefined;
}) {
  const { t, i18n } = useTranslation('art');
  const cap = opening?.slotCap ?? null;
  const left =
    cap === null ? null : Math.max(0, cap - (opening?.slotsTaken ?? 0));
  const closesAt = opening?.slotCapEndsAt ?? null;
  const parts = [
    t('commission.order.status.open'),
    left !== null && t('commission.order.status.slotsLeft', { left, cap }),
    closesAt &&
      t('commission.order.status.closes', {
        date: new Date(closesAt).toLocaleDateString(i18n.language, {
          month: 'short',
          day: 'numeric',
        }),
      }),
  ].filter(Boolean);

  return (
    <div className="bg-night text-night-foreground">
      <div className="px-4 pt-8 pb-9 sm:px-10 sm:pt-10">
        <h1 className="font-serif text-[34px] leading-tight font-semibold sm:text-[44px]">
          {t('commission.form.title')}
        </h1>
        <p className="nums mt-2 flex items-center gap-2 text-[13px] text-night-muted">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          {parts.join(' · ')}
        </p>
      </div>
    </div>
  );
}
