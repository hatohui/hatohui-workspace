import { ArtistOrderPage } from '@/components/order-detail/ArtistOrderPage';

export default async function CommissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ArtistOrderPage id={id} />;
}
