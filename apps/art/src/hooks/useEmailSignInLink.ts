'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import { ApiError, useRequestEmailSignInLink } from '@hatohui/models';
import type { EmailSignInRequestDto } from '@hatohui/models';
import {
  SIGN_IN_LINK_RESEND_SECONDS,
  SIGN_IN_TOO_MANY_STATUS,
} from '@/constants/commission';
import { useResendCountdown } from './useResendCountdown';

export function useEmailSignInLink() {
  const { t } = useTranslation('art');
  const request = useRequestEmailSignInLink();
  const countdown = useResendCountdown(SIGN_IN_LINK_RESEND_SECONDS);
  const [lastRequest, setLastRequest] = useState<EmailSignInRequestDto | null>(
    null,
  );

  const send = async (data: EmailSignInRequestDto) => {
    try {
      await request.mutateAsync({ data });
      setLastRequest(data);
      countdown.start();
    } catch {
      return;
    }
  };

  const error = request.error
    ? request.error instanceof ApiError &&
      request.error.status === SIGN_IN_TOO_MANY_STATUS
      ? t('signIn.tooMany')
      : t('signIn.sendFailed')
    : null;

  return {
    send,
    resend: () => (lastRequest ? send(lastRequest) : undefined),
    reset: () => {
      setLastRequest(null);
      request.reset();
    },
    isSent: lastRequest !== null,
    isSending: request.isPending,
    error,
    resendIn: countdown.isWaiting ? countdown.label : null,
  };
}
