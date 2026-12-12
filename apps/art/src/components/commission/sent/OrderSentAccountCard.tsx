'use client';

import Link from 'next/link';
import { ArrowRight, Mail } from 'lucide-react';
import { Trans, useTranslation } from '@hatohui/i18n';
import { GoogleIcon, useAuth, useGoogleAuth } from '@hatohui/libs';
import { Button, Spinner, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import { useEmailSignInLink } from '@/hooks/useEmailSignInLink';
import { SignInLinkSent } from '@/components/auth/SignInLinkSent';

export function OrderSentAccountCard({
  email,
  accessCode,
  orderHref,
  isSignedIn,
}: {
  email: string;
  accessCode: string | null;
  orderHref: string;
  isSignedIn: boolean;
}) {
  const { t } = useTranslation('art');
  const { isLoggingIn } = useAuth();
  const login = useGoogleAuth();
  const link = useEmailSignInLink();

  if (isSignedIn) {
    return (
      <section className={cn(CARD_CLASS, 'space-y-4 p-6 sm:p-7')}>
        <h2 className="text-xl font-semibold">
          {t('commission.sent.homeTitle')}
        </h2>
        <p className="text-[15px] text-text-2">
          {t('commission.sent.homeBody')}
        </p>
        <Button asChild className={PRIMARY_BUTTON_CLASS}>
          <Link href={orderHref}>
            {t('commission.sent.openOrder')}
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </section>
    );
  }

  if (link.isSent) {
    return (
      <section className={cn(CARD_CLASS, 'p-6 sm:p-7')}>
        <SignInLinkSent link={link} email={email} />
      </section>
    );
  }

  return (
    <section className={cn(CARD_CLASS, 'space-y-4 p-6 sm:p-7')}>
      <h2 className="text-xl font-semibold">
        {t('commission.sent.keepUpTitle')}
      </h2>
      <p className="text-[15px] text-text-2">
        {email ? (
          <Trans
            t={t}
            i18nKey="commission.sent.keepUpBody"
            values={{ email }}
            components={{ email: <span className="text-foreground" /> }}
          />
        ) : (
          t('commission.sent.keepUpBodyNoEmail')
        )}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        {accessCode && (
          <Button
            type="button"
            className={PRIMARY_BUTTON_CLASS}
            disabled={link.isSending}
            onClick={() => void link.send({ accessCode })}
          >
            {link.isSending ? <Spinner /> : <Mail aria-hidden />}
            {t('signIn.emailLink')}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className={OUTLINE_BUTTON_CLASS}
          disabled={isLoggingIn}
          onClick={() => login()}
        >
          {isLoggingIn ? <Spinner /> : <GoogleIcon />}
          {t('commission.sent.google')}
        </Button>
      </div>
      {link.error && (
        <p role="alert" className="text-[13px] text-destructive">
          {link.error}
        </p>
      )}
    </section>
  );
}
