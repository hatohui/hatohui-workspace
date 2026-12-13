'use client';

import { FormSkeleton } from './SkeletonParts';
import { LoadingRegion } from './LoadingRegion';

/** The body of a settings-style editor while its saved values load. */
export function EditorPageSkeleton({
  fields,
  tall,
}: {
  fields?: number;
  tall?: number;
}) {
  return (
    <LoadingRegion>
      <FormSkeleton fields={fields} tall={tall} />
    </LoadingRegion>
  );
}
