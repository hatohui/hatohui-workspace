'use client';

import { Mail } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { GoogleIcon } from '@hatohui/libs';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Spinner,
} from '@hatohui/ui';
import {
  FIELD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import {
  FIND_MY_ORDER_EMAIL_ID,
  QUEUE_UNLOCK_SHEET_CLASS,
} from '@/constants/queue';
import type { useFindMyOrder } from '@/hooks/useFindMyOrder';
import { SignInLinkSent } from '@/components/auth/SignInLinkSent';

export function FindMyOrderDialog({
  find,
}: {
  find: ReturnType<typeof useFindMyOrder>;
}) {
  const { t } = useTranslation('art');
  const { link } = find;

  return (
    <Dialog open={find.isOpen} onOpenChange={(open) => !open && find.close()}>
      <DialogContent
        className={`${QUEUE_UNLOCK_SHEET_CLASS} bg-surface p-6 sm:p-8`}
      >
        {link.isSent ? (
          <>
            <DialogTitle className="sr-only">
              {t('signIn.sentTitle')}
            </DialogTitle>
            <SignInLinkSent
              link={link}
              email={find.email.trim()}
              onUseAnother={find.useAnother}
            />
          </>
        ) : (
          <div className="space-y-5">
            <DialogHeader className="items-start gap-1.5 text-left">
              <DialogTitle className="font-serif text-[32px] leading-tight font-semibold">
                {t('queue.find.title')}
              </DialogTitle>
              <DialogDescription className="text-[15px] text-text-2">
                {t('queue.find.body')}
              </DialogDescription>
            </DialogHeader>
            <Button
              type="button"
              variant="outline"
              className={`${OUTLINE_BUTTON_CLASS} w-full`}
              disabled={find.isLoggingIn}
              onClick={find.signInWithGoogle}
            >
              {find.isLoggingIn ? <Spinner /> : <GoogleIcon />}
              {t('commission.sent.google')}
            </Button>
            <div className="flex items-center gap-3 text-[13px] text-text-2">
              <span aria-hidden className="h-px flex-1 bg-edge" />
              {t('queue.find.or')}
              <span aria-hidden className="h-px flex-1 bg-edge" />
            </div>
            <form
              noValidate
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void find.sendLink();
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor={FIND_MY_ORDER_EMAIL_ID} className="text-[13px]">
                  {t('signIn.emailLabel')}
                </Label>
                <Input
                  id={FIND_MY_ORDER_EMAIL_ID}
                  type="email"
                  autoComplete="email"
                  required
                  placeholder={t('signIn.emailPlaceholder')}
                  value={find.email}
                  onChange={(event) => find.setEmail(event.target.value)}
                  className={FIELD_CLASS}
                />
              </div>
              <Button
                type="submit"
                className={`${PRIMARY_BUTTON_CLASS} w-full`}
                disabled={link.isSending || !find.email.trim()}
              >
                {link.isSending ? <Spinner /> : <Mail aria-hidden />}
                {t('signIn.emailLink')}
              </Button>
              {link.error && (
                <p role="alert" className="text-[13px] text-destructive">
                  {link.error}
                </p>
              )}
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
