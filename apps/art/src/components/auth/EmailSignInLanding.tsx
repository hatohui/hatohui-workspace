'use client';

import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import { useEmailSignInVerify } from '@/hooks/useEmailSignInVerify';
import { SignInVerifying } from './SignInVerifying';
import { SignInLinkRetry } from './SignInLinkRetry';

export function EmailSignInLanding({ token }: { token: string | null }) {
  const state = useEmailSignInVerify(token);

  return (
    <div className="mx-auto max-w-[440px] px-4 py-10 sm:py-16">
      <section className={cn(CARD_CLASS, 'p-6 sm:p-7')}>
        {state === 'verifying' ? (
          <SignInVerifying />
        ) : (
          <SignInLinkRetry isExpired={state === 'expired'} />
        )}
      </section>
    </div>
  );
}
