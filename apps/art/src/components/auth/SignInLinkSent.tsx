'use client';

import { Mail } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Spinner, cn } from '@hatohui/ui';
import { QUIET_BUTTON_CLASS } from '@/constants/ui';
import { SIGN_IN_LINK_MINUTES } from '@/constants/commission';
import type { useEmailSignInLink } from '@/hooks/useEmailSignInLink';
import { SignInStateIcon } from './SignInStateIcon';

export function SignInLinkSent({
  link,
  email,
  onUseAnother,
}: {
  link: ReturnType<typeof useEmailSignInLink>;
  email: string;
  onUseAnother?: () => void;
}) {
  const { t } = useTranslation('art');
  const minutes = SIGN_IN_LINK_MINUTES;

  return (
    <div role="status" className="space-y-4">
      <SignInStateIcon icon={Mail} />
      <div className="space-y-1.5">
        <h2 className="font-serif text-[26px] leading-tight font-semibold">
          {t('signIn.sentTitle')}
        </h2>
        <p className="text-[15px] text-text-2">
          {email
            ? t('signIn.sentBody', { email, minutes })
            : t('signIn.sentBodyNoEmail', { minutes })}
        </p>
      </div>
      <Button
        type="button"
        variant="secondary"
        className="h-11 w-full rounded-lg bg-sunken text-[15px] font-semibold shadow-none hover:bg-edge/60"
        disabled={link.resendIn !== null || link.isSending}
        onClick={() => void link.resend()}
      >
        {link.isSending && <Spinner />}
        {link.resendIn
          ? t('signIn.resendIn', { time: link.resendIn })
          : t('signIn.resend')}
      </Button>
      {link.error && (
        <p role="alert" className="text-[13px] text-destructive">
          {link.error}
        </p>
      )}
      {onUseAnother && (
        <p className="flex items-center justify-center gap-1 text-[13px] text-text-2">
          {t('signIn.wrongEmail')}
          <Button
            type="button"
            variant="ghost"
            className={cn(QUIET_BUTTON_CLASS, 'px-2 text-[13px]')}
            onClick={onUseAnother}
          >
            {t('signIn.useAnother')}
          </Button>
        </p>
      )}
    </div>
  );
}
