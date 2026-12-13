import { QueuePageContent } from '@/components/queue/QueuePageContent';
import { getSiteArtist } from '@/lib/artist';

export default async function QueuePage() {
  const artist = await getSiteArtist();

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <QueuePageContent artistId={artist.id} />
    </main>
  );
}
