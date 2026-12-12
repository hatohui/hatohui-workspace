'use client';

import { useState } from 'react';
import { Clock, Mail, TriangleAlert } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Input, Label, Spinner } from '@hatohui/ui';
import { FIELD_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import { QUEUE_ROUTE } from '@/constants/queue';
import { SIGN_IN_LINK_MINUTES } from '@/constants/commission';
import { useEmailSignInLink } from '@/hooks/useEmailSignInLink';
import { SignInLinkSent } from './SignInLinkSent';
import { SignInStateIcon } from './SignInStateIcon';

const EMAIL_INPUT_ID = 'sign-in-email';

export function SignInLinkRetry({ isExpired }: { isExpired: boolean }) {
  const { t } = useTranslation('art');
  const link = useEmailSignInLink();
  const [email, setEmail] = useState('');

  if (link.isSent) {
    return (
      <SignInLinkSent link={link} email={email} onUseAnother={link.reset} />
    );
  }

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void link.send({ email: email.trim(), redirectPath: QUEUE_ROUTE });
      }}
    >
      <SignInStateIcon icon={isExpired ? Clock : TriangleAlert} />
      <div className="space-y-1.5">
        <h1 className="font-serif text-[26px] leading-tight font-semibold">
          {isExpired ? t('signIn.expiredTitle') : t('signIn.failedTitle')}
        </h1>
        <p className="text-[15px] text-text-2">
          {isExpired
            ? t('signIn.expiredBody', { minutes: SIGN_IN_LINK_MINUTES })
            : t('signIn.failedBody')}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={EMAIL_INPUT_ID} className="text-[13px]">
          {t('signIn.emailLabel')}
        </Label>
        <Input
          id={EMAIL_INPUT_ID}
          type="email"
          autoComplete="email"
          required
          placeholder={t('signIn.emailPlaceholder')}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={FIELD_CLASS}
        />
      </div>
      <Button
        type="submit"
        className={`${PRIMARY_BUTTON_CLASS} w-full`}
        disabled={link.isSending || !email.trim()}
      >
        {link.isSending ? <Spinner /> : <Mail aria-hidden />}
        {t('signIn.sendNew')}
      </Button>
      {link.error && (
        <p role="alert" className="text-[13px] text-destructive">
          {link.error}
        </p>
      )}
    </form>
  );
}
