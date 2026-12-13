'use client';

import { useState } from 'react';
import { useAuth, useGoogleAuth } from '@hatohui/libs';
import { QUEUE_ROUTE } from '@/constants/queue';
import { useEmailSignInLink } from './useEmailSignInLink';

export function useFindMyOrder() {
  const { user, isLoggingIn, logout } = useAuth();
  const google = useGoogleAuth();
  const link = useEmailSignInLink();
  const [isRequested, setIsRequested] = useState(false);
  const [email, setEmail] = useState('');
  const [isSwitching, setIsSwitching] = useState(false);

  const open = () => {
    link.reset();
    setIsRequested(true);
  };

  return {
    // Signing in finishes the job, so the dialog closes on its own.
    isOpen: isRequested && !user,
    open,
    close: () => setIsRequested(false),
    email,
    setEmail,
    link,
    sendLink: () =>
      link.send({ email: email.trim(), redirectPath: QUEUE_ROUTE }),
    useAnother: link.reset,
    signInWithGoogle: () => google(),
    isLoggingIn,
    isSwitching,
    switchEmail: async () => {
      setIsSwitching(true);
      try {
        await logout();
        open();
      } finally {
        setIsSwitching(false);
      }
    },
  };
}
