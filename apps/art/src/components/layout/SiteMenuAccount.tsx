'use client';

import Link from 'next/link';
import { LayoutGrid, LogOut } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { GoogleIcon, useAuth, useGoogleAuth } from '@hatohui/libs';
import { Avatar, Button, Spinner } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, SITE_MENU_ROW_CLASS } from '@/constants/ui';
import { WORKSPACE_HOME_ROUTE } from '@/constants/navigation';

export function SiteMenuAccount({
  onSignOut,
  onNavigate,
}: {
  onSignOut: () => void;
  onNavigate: () => void;
}) {
  const { t } = useTranslation('art');
  const { user, isLoading, isLoggingIn } = useAuth();
  const login = useGoogleAuth();

  if (isLoading) return null;

  if (!user) {
    return (
      <Button
        type="button"
        variant="outline"
        className={`${OUTLINE_BUTTON_CLASS} w-full`}
        disabled={isLoggingIn}
        onClick={() => login()}
      >
        {isLoggingIn ? <Spinner /> : <GoogleIcon />}
        {t('site.menu.signIn')}
      </Button>
    );
  }

  return (
    <div className="space-y-0.5">
      <div className="flex min-h-12 items-center gap-3 px-2">
        <Avatar
          src={user.avatarUrl}
          alt={user.name}
          className="size-8 bg-tint-coral text-accent-foreground"
        />
        <span className="min-w-0 truncate text-[17px] font-semibold">
          {user.name}
        </span>
      </div>
      {user.isArtist && (
        <Link
          href={WORKSPACE_HOME_ROUTE}
          onClick={onNavigate}
          className={SITE_MENU_ROW_CLASS}
        >
          <LayoutGrid className="size-5 text-text-2" aria-hidden />
          {t('site.nav.workspace')}
        </Link>
      )}
      <button type="button" onClick={onSignOut} className={SITE_MENU_ROW_CLASS}>
        <LogOut className="size-5 text-text-2" aria-hidden />
        {t('site.menu.signOut')}
      </button>
    </div>
  );
}
