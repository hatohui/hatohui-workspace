import type { Metadata } from 'next';
import { UnsubscribePage } from '@/components/closed/UnsubscribePage';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <main>
      <UnsubscribePage token={token} />
    </main>
  );
}
