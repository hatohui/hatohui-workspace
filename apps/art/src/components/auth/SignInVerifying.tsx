'use client';

import { RefreshCw } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { SignInStateIcon } from './SignInStateIcon';

export function SignInVerifying() {
  const { t } = useTranslation('art');

  return (
    <div role="status" className="space-y-4">
      <SignInStateIcon icon={RefreshCw} />
      <h1 className="font-serif text-[26px] leading-tight font-semibold">
        {t('signIn.verifying')}
      </h1>
      <div className="h-1 overflow-hidden rounded-full bg-sunken">
        <div className="h-full w-2/5 animate-pulse rounded-full bg-primary" />
      </div>
    </div>
  );
}
