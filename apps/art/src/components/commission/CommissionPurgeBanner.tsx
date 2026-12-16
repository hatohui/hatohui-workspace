'use client';

import { useTranslation } from '@hatohui/i18n';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';

export function CommissionPurgeBanner({
  purgedAt,
  purgeAt,
  finished,
}: {
  purgedAt: string | null;
  purgeAt: string | null;
  /** Completed orders keep their artwork; cancelled or declined ones have none. */
  finished: boolean;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();

  if (!purgedAt && !purgeAt) return null;

  return (
    <p className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
      {purgedAt
        ? t('commission.admin.purge.purged', { date: format.date(purgedAt) })
        : t(
            finished
              ? 'commission.admin.purge.scheduled'
              : 'commission.admin.purge.scheduledClosed',
            {
              date: format.date(purgeAt),
            },
          )}
    </p>
  );
}
