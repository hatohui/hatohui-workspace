import { assets } from '@hatohui/models';
import '@/lib/api';
import { GalleryGrid } from '@/components/gallery/GalleryGrid';
import {
  GALLERY_PAGE_SIZE,
  GALLERY_PROJECTS_SECTION,
  GALLERY_SECTION_PARAM,
  GALLERY_TAG_PARAM,
} from '@/constants/gallery';
import { GALLERY_ROUTE, PROJECTS_ROUTE } from '@/constants/navigation';
import { getSiteArtist } from '@/lib/artist';
import { withSession } from '@/lib/session';

// The gallery must reflect live uploads, and the CI build has no reachable
// API to prerender against anyway - always render this route per-request.
export const dynamic = 'force-dynamic';

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const section = params[GALLERY_SECTION_PARAM];
  const tag = params[GALLERY_TAG_PARAM];
  const initialTags = (Array.isArray(tag) ? tag : [tag]).filter(
    (value): value is string => Boolean(value),
  );
  const artist = await getSiteArtist();
  const response = await assets(
    { page: 1, pageSize: GALLERY_PAGE_SIZE, uploadedById: artist.id },
    await withSession(),
  );

  return (
    <main className="px-4 pt-4 pb-12 sm:px-5">
      <GalleryGrid
        artistId={artist.id}
        galleryBasePath={GALLERY_ROUTE}
        projectBasePath={PROJECTS_ROUTE}
        initialSection={
          section === GALLERY_PROJECTS_SECTION ? 'projects' : 'assets'
        }
        initialTags={initialTags}
        initialData={{
          items: response.data.items,
          total: response.data.total,
        }}
      />
    </main>
  );
}
