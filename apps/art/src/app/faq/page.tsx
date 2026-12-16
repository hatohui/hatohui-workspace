import { artistFaq } from '@hatohui/models';
import '@/lib/api';
import { FaqList } from '@/components/faq/FaqList';

export const dynamic = 'force-dynamic';

export default async function FaqPage() {
  const faq = await artistFaq();

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-14">
      <FaqList items={faq.data.items} />
    </main>
  );
}
