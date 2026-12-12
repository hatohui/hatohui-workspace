'use client';

import { useTranslation } from '@hatohui/i18n';
import { useArtistCommissionOpening } from '@/hooks/useArtistCommissionOpening';
import { CommissionForm } from './CommissionForm';
import { CommissionClosedNotice } from './CommissionClosedNotice';

export function CommissionIntake({
  artistId,
  artistName,
}: {
  artistId: string;
  artistName: string;
}) {
  const { t } = useTranslation('art');
  const { opening, isOpen, isLoading } = useArtistCommissionOpening(artistId);

  if (isLoading) {
    return (
      <p role="status" className="mx-auto max-w-xl px-4 py-10 text-text-2">
        {t('common:loading')}
      </p>
    );
  }

  if (isOpen) {
    return <CommissionForm artistId={artistId} opening={opening} />;
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <CommissionClosedNotice opening={opening} artistName={artistName} />
    </div>
  );
}
