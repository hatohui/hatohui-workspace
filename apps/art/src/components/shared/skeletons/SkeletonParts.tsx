import { Skeleton } from '@hatohui/ui';

/** A page title, an optional line under it and an optional action on the right. */
export function HeaderSkeleton({
  description = true,
  action = false,
  titleClassName = 'h-9 w-56',
}: {
  description?: boolean;
  action?: boolean;
  titleClassName?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className={titleClassName} />
        {description && <Skeleton className="h-4 w-72 max-w-full" />}
      </div>
      {action && <Skeleton className="h-11 w-32 rounded-lg" />}
    </div>
  );
}

/** Label and box pairs, ending with a save button. */
export function FormSkeleton({
  fields = 4,
  tall = 1,
}: {
  fields?: number;
  /** How many of the fields are long text boxes. */
  tall?: number;
}) {
  return (
    <div className="max-w-2xl space-y-5">
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton
            className={index < tall ? 'h-32 w-full' : 'h-11 w-full rounded-lg'}
          />
        </div>
      ))}
      <Skeleton className="h-11 w-28 rounded-lg" />
    </div>
  );
}

/** Stacked rows such as cards or list items. */
export function RowsSkeleton({
  rows = 4,
  rowClassName = 'h-18 rounded-xl',
}: {
  rows?: number;
  rowClassName?: string;
}) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className={rowClassName} />
      ))}
    </div>
  );
}
