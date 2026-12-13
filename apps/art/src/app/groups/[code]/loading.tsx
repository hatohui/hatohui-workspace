import { GroupPageSkeleton } from '@/components/groups/GroupsSkeleton';

export default function Loading() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <GroupPageSkeleton />
    </main>
  );
}
