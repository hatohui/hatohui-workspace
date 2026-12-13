'use client';

import { Skeleton } from '@hatohui/ui';
import { LoadingRegion } from '@/components/shared/skeletons/LoadingRegion';

export function ProjectsGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <LoadingRegion className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </LoadingRegion>
  );
}
