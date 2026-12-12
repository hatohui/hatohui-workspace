'use client';

import Link from 'next/link';
import { useTranslation } from '@hatohui/i18n';
import { useAuth } from '@hatohui/libs';
import { GoogleLoginIconButton } from './GoogleLoginIconButton';
import { PreferencesMenu } from './PreferencesMenu';
import { SiteLogo } from './SiteLogo';
import { SiteNav } from './SiteNav';
import { WorkspaceButton } from './WorkspaceButton';
import { AccountMenu } from './AccountMenu';
import { SiteMenu } from './SiteMenu';
import { HOME_ROUTE } from '@/constants/navigation';

export function SiteHeader() {
  const { t } = useTranslation('art');
  const { user, isLoading } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-[color-mix(in_oklab,var(--canvas)_94%,transparent)] backdrop-blur-xl backdrop-saturate-50 supports-[backdrop-filter]:bg-[color-mix(in_oklab,var(--canvas)_88%,transparent)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2 py-2 sm:px-4 md:gap-4 md:px-6 md:py-3">
        <Link
          href={HOME_ROUTE}
          className="hidden min-h-10 items-center gap-2 font-serif text-lg md:flex"
        >
          <SiteLogo />
          {t('site.title')}
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
        </Link>
        <SiteNav className="min-w-0 flex-1 md:flex-none" />
        <div className="hidden items-center gap-2 md:flex">
          <PreferencesMenu />
          {!isLoading && !user && <GoogleLoginIconButton />}
          {user && (
            <>
              {user.isArtist && <WorkspaceButton />}
              <AccountMenu user={user} />
            </>
          )}
        </div>
        <SiteMenu className="md:hidden" />
      </div>
    </header>
  );
}
