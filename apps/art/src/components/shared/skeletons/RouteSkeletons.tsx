'use client';

import { Skeleton } from '@hatohui/ui';
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton';
import { GallerySkeletonGrid } from '@/components/gallery/GallerySkeletonGrid';
import { GalleryTagSkeleton } from '@/components/gallery/GalleryTagSkeleton';
import { OrderFormSkeleton } from '@/components/commission/order/OrderFormSkeleton';
import { QueueColumnsSkeleton } from '@/components/queue/QueueBoard';
import { ClientOrderSkeleton } from '@/components/orders/ClientOrderSkeleton';
import { ORDER_PAGE_MAIN_CLASS } from '@/constants/queue';
import { HeaderSkeleton } from './SkeletonParts';
import { LoadingRegion } from './LoadingRegion';

/** The home page hero. */
export function LandingSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-6">
      <LoadingRegion className="flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center gap-6 py-16">
        <Skeleton className="size-24 rounded-full sm:size-28" />
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-12 w-72 max-w-full sm:w-96" />
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Skeleton className="h-11 w-40 rounded-lg" />
          <Skeleton className="h-11 w-32 rounded-lg" />
        </div>
      </LoadingRegion>
    </main>
  );
}

/** The public gallery: tabs and tags on the side, pieces on the right. */
export function GalleryPageSkeleton() {
  return (
    <main className="px-4 pt-4 pb-12 sm:px-5">
      <LoadingRegion className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Skeleton className="h-11 w-full rounded-lg" />
          <Skeleton className="h-11 w-full rounded-lg" />
          <GalleryTagSkeleton />
        </div>
        <GallerySkeletonGrid rows={3} />
      </LoadingRegion>
    </main>
  );
}

/** One artwork or project: back link, the large image, then its details. */
export function ArtworkPageSkeleton({ padded = true }: { padded?: boolean }) {
  const body = (
    <LoadingRegion className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-5 w-28" />
      </div>
      <Skeleton className="mx-auto aspect-[4/3] max-h-[calc(100vh-12rem)] w-full max-w-3xl rounded-none" />
      <div className="space-y-2">
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-5 w-full" />
        ))}
      </div>
    </LoadingRegion>
  );
  return padded ? (
    <main className="mx-auto max-w-6xl px-6 py-10">{body}</main>
  ) : (
    body
  );
}

/** The FAQ page: title, intro, then question rows. */
export function FaqPageSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-14">
      <LoadingRegion className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
        <div className="space-y-6">
          <Skeleton className="h-11 w-64 max-w-full" />
          <Skeleton className="hidden h-11 w-52 rounded-lg lg:block" />
        </div>
        <div className="mt-6 space-y-2 lg:mt-0">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="flex min-h-16 items-center rounded-xl bg-surface px-6 shadow-card"
            >
              <Skeleton className="h-5 w-3/4" />
            </div>
          ))}
        </div>
      </LoadingRegion>
    </main>
  );
}

/** The public queue: title, then the stage columns. */
export function QueuePageSkeleton() {
  return (
    <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <LoadingRegion className="space-y-8">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-11 w-36 rounded-lg" />
        </div>
        <QueueColumnsSkeleton />
      </LoadingRegion>
    </main>
  );
}

/** A client's order page. */
export function OrderPageSkeleton() {
  return (
    <main className={ORDER_PAGE_MAIN_CLASS}>
      <ClientOrderSkeleton />
    </main>
  );
}

/** The order form before the artist's commission details arrive. */
export function CommissionPageSkeleton() {
  return (
    <main>
      <div className="mx-auto max-w-[640px] space-y-6 px-4 pt-5 pb-6 sm:px-10 sm:pt-8 lg:max-w-[1216px] lg:px-6 lg:pt-10">
        <Skeleton className="h-8 w-56 rounded-lg lg:h-5 lg:w-40" />
        <OrderFormSkeleton />
      </div>
    </main>
  );
}

/** The workspace home. */
export function DashboardPageSkeleton() {
  return (
    <LoadingRegion className="space-y-6">
      <HeaderSkeleton description={false} />
      <DashboardSkeleton />
    </LoadingRegion>
  );
}
