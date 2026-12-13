'use client';

import { Skeleton } from '@hatohui/ui';
import { LoadingRegion } from '@/components/shared/skeletons/LoadingRegion';

export function CommissionProgressSkeleton() {
  return (
    <LoadingRegion className="space-y-3">
      {Array.from({ length: 2 }, (_, index) => (
        <div key={index} className="flex gap-3">
          <Skeleton className="size-16 shrink-0 rounded-md" />
          <div className="flex-1 space-y-2 pt-1">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}
