'use client';

import { Skeleton } from '@hatohui/ui';
import { LoadingRegion } from '@/components/shared/skeletons/LoadingRegion';
import { CARD_CLASS } from '@/constants/ui';

/** The artist's order page: header band, stage strip, then two columns. */
export function ArtistOrderSkeleton() {
  return (
    <LoadingRegion>
      <div className="-mx-4 border-b border-edge bg-surface px-4 pt-5 pb-5 sm:-mx-6 sm:px-6 md:-mt-6 md:pt-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-9 w-72 max-w-full" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-11 w-36 rounded-lg" />
            <Skeleton className="size-11 rounded-lg" />
          </div>
        </div>
        <div className="mt-5 flex gap-2">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="min-w-[7.5rem] flex-1 space-y-2">
              <Skeleton className="h-1 w-full" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-xl" />
          <div className={`${CARD_CLASS} space-y-3 p-6`}>
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        <div className="space-y-4">
          <div className={`${CARD_CLASS} space-y-3 p-6`}>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-1 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      </div>
    </LoadingRegion>
  );
}
