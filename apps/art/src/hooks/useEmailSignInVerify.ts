'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@hatohui/libs';
import { ApiError, useVerifyEmailSignInLink } from '@hatohui/models';
import { QUEUE_ROUTE } from '@/constants/queue';
import { SIGN_IN_LINK_EXPIRED_STATUSES } from '@/constants/commission';

type VerifyState = 'verifying' | 'expired' | 'failed';

function safePath(path: string): string {
  return path.startsWith('/') && !path.startsWith('//') ? path : QUEUE_ROUTE;
}

export function useEmailSignInVerify(token: string | null) {
  const router = useRouter();
  const { refetchUser } = useAuth();
  const verify = useVerifyEmailSignInLink();
  const hasStarted = useRef(false);
  const [state, setState] = useState<VerifyState>(
    token ? 'verifying' : 'expired',
  );

  useEffect(() => {
    if (!token || hasStarted.current) return;
    hasStarted.current = true;
    verify
      .mutateAsync({ data: { token } })
      .then(async (response) => {
        await refetchUser();
        router.replace(safePath(response.data.redirectPath));
      })
      .catch((error: unknown) => {
        const isExpired =
          error instanceof ApiError &&
          SIGN_IN_LINK_EXPIRED_STATUSES.includes(error.status);
        setState(isExpired ? 'expired' : 'failed');
      });
  }, [token, verify, refetchUser, router]);

  return state;
}
