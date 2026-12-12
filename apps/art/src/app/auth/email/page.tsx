import { EmailSignInLanding } from '@/components/auth/EmailSignInLanding';

export default async function EmailSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const value = Array.isArray(token) ? token[0] : token;

  return (
    <main>
      <EmailSignInLanding token={value ?? null} />
    </main>
  );
}
