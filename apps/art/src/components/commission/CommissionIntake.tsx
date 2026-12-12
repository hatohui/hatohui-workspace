'use client';

import { useArtistCommissionOpening } from '@/hooks/useArtistCommissionOpening';
import { CommissionForm } from './CommissionForm';
import { CommissionClosedNotice } from './CommissionClosedNotice';
import { OrderHero } from './order/OrderHero';
import { OrderFormSkeleton } from './order/OrderFormSkeleton';

export function CommissionIntake({
  artistId,
  artistName,
}: {
  artistId: string;
  artistName: string;
}) {
  const { opening, isOpen, isLoading } = useArtistCommissionOpening(artistId);

  if (isLoading) {
    return (
      <>
        <OrderHero opening={undefined} isLoading />
        <div className="mx-auto max-w-[640px] px-4 pt-6 pb-6 sm:px-10 sm:pt-8">
          <OrderFormSkeleton />
        </div>
      </>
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
