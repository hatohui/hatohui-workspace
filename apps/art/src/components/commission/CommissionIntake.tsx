'use client';

import { useArtistCommissionOpening } from '@/hooks/useArtistCommissionOpening';
import { CommissionForm } from './CommissionForm';
import { CommissionClosedNotice } from './CommissionClosedNotice';
import { Skeleton } from '@hatohui/ui';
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
      <div className="mx-auto max-w-[640px] space-y-6 px-4 pt-5 pb-6 sm:px-10 sm:pt-8 lg:max-w-[1216px] lg:px-6 lg:pt-10">
        <Skeleton className="h-8 w-56 rounded-lg bg-sunken lg:h-5 lg:w-40" />
        <OrderFormSkeleton />
      </div>
    );
  }

  if (isOpen) {
    return <CommissionForm artistId={artistId} />;
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <CommissionClosedNotice opening={opening} artistName={artistName} />
    </div>
  );
}
