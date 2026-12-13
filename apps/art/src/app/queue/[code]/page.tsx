import { ClientOrderPage } from '@/components/orders/ClientOrderPage';
import { ORDER_PAGE_MAIN_CLASS } from '@/constants/queue';

export default async function QueueDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return (
    <main className={ORDER_PAGE_MAIN_CLASS}>
      <ClientOrderPage code={code} />
    </main>
  );
}
