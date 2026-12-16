'use client';

import { useId, useState, type FormEvent } from 'react';
import { Bell, Check, CircleAlert, Mail, RotateCw } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Input, Skeleton, Spinner, cn } from '@hatohui/ui';
import { FIELD_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import {
  FOLLOW_EMAIL_PATTERN,
  useCommissionFollow,
} from '@/hooks/useCommissionFollow';

const LINK_CLASS =
  'min-h-11 rounded-md text-[14px] font-semibold text-accent-foreground underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60';

function Done({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div role="status" className="flex gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Check aria-hidden className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[16px] font-semibold">{title}</p>
        <p className="mt-0.5 text-[14px] break-words text-text-2">{body}</p>
        {action && <div className="mt-1">{action}</div>}
      </div>
    </div>
  );
}

/** Follow by email; the closed page's way to hear when commissions open. */
export function CommissionFollowForm({ artistId }: { artistId: string }) {
  const { t } = useTranslation('art');
  const id = useId();
  const follow = useCommissionFollow(artistId);
  const [email, setEmail] = useState('');
  const [triedSend, setTriedSend] = useState(false);
  const { state } = follow;

  if (state.kind === 'loading') {
    return (
      <div aria-hidden className="space-y-3">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }

  if (state.kind === 'already') {
    return (
      <Done
        title={t('commission.closed.follow.alreadyTitle')}
        body={t('commission.closed.follow.alreadyBody', {
          email: state.email,
        })}
      />
    );
  }

  if (state.kind === 'added') {
    return (
      <div className="space-y-3">
        {follow.failed && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-lg bg-tint-coral px-3.5 py-2.5 text-[14px] text-tint-coral-foreground"
          >
            <CircleAlert aria-hidden className="size-4 shrink-0" />
            {t('commission.closed.follow.stopFailed')}
          </p>
        )}
        <Done
          title={t('commission.closed.follow.addedTitle')}
          body={t('commission.closed.follow.addedBody', { email: state.email })}
          action={
            state.signedIn ? (
              <button
                type="button"
                disabled={follow.isStopping}
                onClick={() => void follow.stopAsMe()}
                className={LINK_CLASS}
              >
                {t('commission.closed.follow.stop')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEmail('');
                  setTriedSend(false);
                  follow.startOver();
                }}
                className={LINK_CLASS}
              >
                {t('commission.closed.follow.another')}
              </button>
            )
          }
        />
      </div>
    );
  }

  const heading = (
    <h2 id={`${id}-title`} className="text-[16px] font-semibold">
      {t('commission.closed.follow.title')}
    </h2>
  );
  const failedNote = follow.failed && (
    <p
      role="alert"
      className="flex items-center gap-2 rounded-lg bg-tint-coral px-3.5 py-2.5 text-[14px] text-tint-coral-foreground"
    >
      <CircleAlert aria-hidden className="size-4 shrink-0" />
      {t('commission.closed.follow.failed')}
    </p>
  );
  const sendLabel = follow.isSending
    ? t('commission.closed.follow.sending')
    : follow.failed
      ? t('commission.closed.follow.tryAgain')
      : t('commission.closed.follow.notify');
  const sendIcon = follow.isSending ? (
    <Spinner aria-hidden className="size-4" />
  ) : follow.failed ? (
    <RotateCw aria-hidden />
  ) : (
    <Bell aria-hidden />
  );

  // Signed in: the account email is used, so there is nothing to type.
  if (state.email) {
    return (
      <section aria-labelledby={`${id}-title`} className="space-y-3">
        {heading}
        {failedNote}
        <p className="text-[14px] break-words text-text-2">
          {t('commission.closed.follow.sendTo', { email: state.email })}
        </p>
        <Button
          type="button"
          disabled={follow.isSending}
          onClick={() => void follow.followAsMe()}
          className={cn(PRIMARY_BUTTON_CLASS, 'w-full sm:w-auto')}
        >
          {sendIcon}
          {sendLabel}
        </Button>
      </section>
    );
  }

  const invalid = !FOLLOW_EMAIL_PATTERN.test(email.trim());
  const showInvalid = triedSend && invalid;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTriedSend(true);
    if (invalid || follow.isSending) return;
    void follow.followWithEmail(email.trim());
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-labelledby={`${id}-title`}
      className="space-y-3"
    >
      {heading}
      {failedNote}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor={`${id}-email`} className="sr-only">
            {t('commission.closed.follow.emailLabel')}
          </label>
          <Mail
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-2"
          />
          <Input
            id={`${id}-email`}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t('commission.closed.follow.placeholder')}
            value={email}
            aria-invalid={showInvalid}
            aria-describedby={showInvalid ? `${id}-error` : `${id}-hint`}
            onChange={(event) => setEmail(event.target.value)}
            className={cn(
              FIELD_CLASS,
              'pl-10',
              showInvalid && 'border-destructive',
            )}
          />
        </div>
        <Button
          type="submit"
          disabled={follow.isSending}
          className={cn(PRIMARY_BUTTON_CLASS, 'w-full sm:w-auto')}
        >
          {sendIcon}
          {sendLabel}
        </Button>
      </div>
      {showInvalid ? (
        <p id={`${id}-error`} className="text-[14px] text-destructive">
          {t('commission.closed.follow.invalid')}
        </p>
      ) : (
        <p id={`${id}-hint`} className="text-[13px] text-text-2">
          {t('commission.closed.follow.hint')}
        </p>
      )}
    </form>
  );
}
