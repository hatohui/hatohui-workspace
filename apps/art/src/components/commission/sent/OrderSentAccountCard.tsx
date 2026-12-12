'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Trans, useTranslation } from '@hatohui/i18n';
import { GoogleIcon, useAuth, useGoogleAuth } from '@hatohui/libs';
import { Button, Spinner, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import { QUEUE_ROUTE } from '@/constants/navigation';

export function OrderSentAccountCard({
  email,
  isSignedIn,
}: {
  email: string;
  isSignedIn: boolean;
}) {
  const { t } = useTranslation('art');
  const { isLoggingIn } = useAuth();
  const login = useGoogleAuth();

  return (
    <section className={cn(CARD_CLASS, 'space-y-4 p-6 sm:p-7')}>
      <h2 className="text-xl font-semibold">
        {isSignedIn
          ? t('commission.sent.homeTitle')
          : t('commission.sent.keepUpTitle')}
      </h2>
      <p className="text-[15px] text-text-2">
        {isSignedIn ? (
          t('commission.sent.homeBody')
        ) : email ? (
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
      {isSignedIn ? (
        <Button asChild className={PRIMARY_BUTTON_CLASS}>
          <Link href={QUEUE_ROUTE}>
            {t('commission.sent.openOrders')}
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      ) : (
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
      )}
    </section>
  );
}
