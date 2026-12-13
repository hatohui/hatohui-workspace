'use client';

import { HeaderSkeleton, RowsSkeleton } from './SkeletonParts';
import { LoadingRegion } from './LoadingRegion';

/** Any workspace page while the server is still preparing it. */
export function WorkspacePageSkeleton() {
  return (
    <LoadingRegion className="space-y-6">
      <HeaderSkeleton action />
      <RowsSkeleton rows={4} rowClassName="h-20 rounded-xl" />
    </LoadingRegion>
  );
}
