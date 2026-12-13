'use client';

import { Skeleton } from '@hatohui/ui';
import { LoadingRegion } from '@/components/shared/skeletons/LoadingRegion';

/** The artist's order page: header with toggles, the idea, then the panels. */
export function CommissionDetailSkeleton() {
  return (
    <LoadingRegion className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-36 rounded-lg" />
          <Skeleton className="h-11 w-36 rounded-lg" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-3/5" />
      </div>
      <Skeleton className="h-28 w-full rounded-lg" />
      <Skeleton className="h-11 w-48 rounded-lg" />
      <Skeleton className="h-36 w-full rounded-lg" />
      <Skeleton className="h-48 w-full rounded-lg" />
    </LoadingRegion>
  );
}
