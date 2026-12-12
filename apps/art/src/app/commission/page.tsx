import { CommissionIntake } from '@/components/commission/CommissionIntake';
import { getSiteArtist } from '@/lib/artist';

export default async function CommissionPage() {
  const artist = await getSiteArtist();

  return (
    <main>
      <CommissionIntake artistId={artist.id} artistName={artist.name} />
    </main>
  );
}
