'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@hatohui/libs';
import {
  getMyCommissionFollowQueryKey,
  useFollowCommissionsAsMe,
  useMyCommissionFollow,
  useSubscribeToCommissionOpenings,
  useUnfollowCommissionsAsMe,
  type FollowResultDto,
} from '@hatohui/models';

export const FOLLOW_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type FollowState =
  | { kind: 'loading' }
  | { kind: 'form'; email: string | null }
  | { kind: 'added'; email: string; signedIn: boolean }
  | { kind: 'already'; email: string };

/** Follow by email on the closed page, for guests and signed-in clients. */
export function useCommissionFollow(artistId: string) {
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuth();
  const signedIn = Boolean(user);
  const mine = useMyCommissionFollow(
    { artistId },
    { query: { enabled: signedIn, retry: false } },
  );
  const subscribe = useSubscribeToCommissionOpenings();
  const followMe = useFollowCommissionsAsMe();
  const unfollowMe = useUnfollowCommissionsAsMe();
  const [result, setResult] = useState<FollowResultDto | null>(null);
  const [failed, setFailed] = useState(false);

  const refreshMine = () =>
    queryClient.invalidateQueries({
      queryKey: getMyCommissionFollowQueryKey({ artistId }),
    });

  const settle = (data: FollowResultDto) => {
    setFailed(false);
    setResult(data);
  };

  const followWithEmail = async (email: string) => {
    setFailed(false);
    try {
      const response = await subscribe.mutateAsync({
        data: { artistId, email },
      });
      settle(response.data);
    } catch {
      setFailed(true);
    }
  };

  const followAsMe = async () => {
    setFailed(false);
    try {
      const response = await followMe.mutateAsync({ data: { artistId } });
      settle(response.data);
      await refreshMine();
    } catch {
      setFailed(true);
    }
  };

  const stopAsMe = async () => {
    setFailed(false);
    try {
      await unfollowMe.mutateAsync({ params: { artistId } });
      setResult(null);
      await refreshMine();
    } catch {
      setFailed(true);
    }
  };

  const startOver = () => {
    setResult(null);
    setFailed(false);
  };

  const myEmail = mine.data?.data.email ?? null;
  let state: FollowState;
  if (authLoading || (signedIn && mine.isPending)) {
    state = { kind: 'loading' };
  } else if (result?.status === 'ALREADY_FOLLOWING') {
    state = { kind: 'already', email: result.email };
  } else if (result?.status === 'ADDED') {
    state = { kind: 'added', email: result.email, signedIn };
  } else if (signedIn && mine.data?.data.following && myEmail) {
    state = { kind: 'added', email: myEmail, signedIn: true };
  } else {
    state = { kind: 'form', email: signedIn ? myEmail : null };
  }

  return {
    state,
    failed,
    isSending: subscribe.isPending || followMe.isPending,
    isStopping: unfollowMe.isPending,
    followWithEmail,
    followAsMe,
    stopAsMe,
    startOver,
  };
}
