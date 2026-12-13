'use client';

import { Skeleton } from '@hatohui/ui';
import { LoadingRegion } from '@/components/shared/skeletons/LoadingRegion';

/** Group cards in the artist's list. */
export function GroupCardsSkeleton() {
  return (
    <LoadingRegion className="space-y-4">
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className="space-y-3 rounded-lg border border-border bg-card p-4"
        >
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** A client's group page: title, details, then the comments. */
export function GroupPageSkeleton() {
  return (
    <LoadingRegion className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-24 w-full rounded-lg" />
      <div className="space-y-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-16 w-full rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-28 w-full rounded-lg" />
    </LoadingRegion>
  );
}
