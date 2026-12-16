import { assets } from '@hatohui/models';
import '@/lib/api';
import { CommissionIntake } from '@/components/commission/CommissionIntake';
import { getSiteArtist } from '@/lib/artist';

export const dynamic = 'force-dynamic';

/** The newest piece, shown as the closed page's banner. Optional. */
async function latestCover(artistId: string): Promise<string | null> {
  try {
    const response = await assets({
      page: 1,
      pageSize: 1,
      uploadedById: artistId,
    });
    const asset = response.data.items[0];
    return asset ? (asset.thumbnailUrl ?? asset.publicUrl) : null;
  } catch {
    return null;
  }
}

export default async function CommissionPage() {
  const artist = await getSiteArtist();
  const coverUrl = await latestCover(artist.id);

  return (
    <main>
      <CommissionIntake artistId={artist.id} coverUrl={coverUrl} />
    </main>
  );
}
