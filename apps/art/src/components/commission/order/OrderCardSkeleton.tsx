import { Skeleton } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';

export function OrderCardSkeleton({ rows }: { rows: number }) {
  return (
    <div aria-hidden className={`${CARD_CLASS} space-y-3 p-5 sm:p-6`}>
      <Skeleton className="mb-4 h-6 w-32 bg-sunken" />
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-12 w-full rounded-lg bg-sunken" />
      ))}
    </div>
  );
}
