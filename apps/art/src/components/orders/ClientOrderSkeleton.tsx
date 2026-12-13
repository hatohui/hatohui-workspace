'use client';

import { Skeleton } from '@hatohui/ui';
import { LoadingRegion } from '@/components/shared/skeletons/LoadingRegion';
import { CARD_CLASS } from '@/constants/ui';

/** The client's order page: header, the dark card, then two columns. */
export function ClientOrderSkeleton() {
  return (
    <LoadingRegion className="space-y-6">
      <div className="space-y-2.5">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-60 max-w-full" />
        <Skeleton className="h-10 w-80 max-w-full" />
        <Skeleton className="h-7 w-56" />
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <div className="min-w-0 space-y-4">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-12 w-56 rounded-xl" />
          <div className={`${CARD_CLASS} space-y-3 px-5 py-6 sm:px-6`}>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full max-w-lg" />
            <Skeleton className="h-4 w-3/4 max-w-md" />
            <div className="grid grid-cols-2 gap-3 pt-2 sm:max-w-md">
              <Skeleton className="aspect-[3/4] w-full rounded-lg" />
              <Skeleton className="aspect-[3/4] w-full rounded-lg" />
            </div>
          </div>
        </div>
        <div className="hidden space-y-4 lg:block">
          <div className={`${CARD_CLASS} space-y-5 px-6 py-6`}>
            <Skeleton className="h-5 w-24" />
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="size-6 rounded-full" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))}
          </div>
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      </div>
    </LoadingRegion>
  );
}
