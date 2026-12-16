'use client';

import { useTranslation } from '@hatohui/i18n';
import { useAuth } from '@hatohui/libs';
import { useArtistCommissionOpening } from './useArtistCommissionOpening';
import { useCommissionFormatters } from './useCommissionFormatters';

/** Who is signed in and whether their commissions are open. */
export function useArtistShellStatus() {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const { user } = useAuth();
  const isArtist = Boolean(user?.isArtist);
  const { opening, isOpen, isLoading } = useArtistCommissionOpening(
    user?.id ?? '',
    isArtist,
  );

  const scheduled =
    opening?.status === 'SCHEDULED' && opening.scheduledAt
      ? opening.scheduledAt
      : null;

  const label = isOpen
    ? t('app.shell.open')
    : scheduled
      ? t('app.shell.opens', { date: format.date(scheduled) })
      : t('app.shell.closed');

  // The phone bar has room for a few characters only.
  const short =
    isOpen && opening?.slotCap
      ? t('app.shell.slots', {
          taken: opening.slotsTaken,
          cap: opening.slotCap,
        })
      : isOpen
        ? t('app.shell.openShort')
        : scheduled
          ? format.date(scheduled)
          : t('app.shell.closedShort');

  return {
    user,
    isArtist,
    status: isArtist && !isLoading ? { isOpen, label, short } : null,
  };
}
