'use client';

import Link from 'next/link';
import { ChevronRight, Languages } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { SITE_MENU_ROW_CLASS } from '@/constants/ui';
import { HOME_ROUTE } from '@/constants/navigation';
import { useLanguagePreference } from '@/hooks/useLanguagePreference';
import { SiteLogo } from './SiteLogo';
import { SiteMenuAccount } from './SiteMenuAccount';
import { SiteMenuTheme } from './SiteMenuTheme';

export function SiteMenuMain({
  onSignOut,
  onNavigate,
  onLanguage,
}: {
  onSignOut: () => void;
  onNavigate: () => void;
  onLanguage: () => void;
}) {
  const { t } = useTranslation('art');
  const { locales } = useLanguagePreference();
  const language = locales.find((locale) => locale.selected)?.name;

  return (
    <div className="space-y-2">
      <SiteMenuAccount onSignOut={onSignOut} onNavigate={onNavigate} />
      <SiteMenuTheme />
      <div className="divide-y divide-edge">
        <button
          type="button"
          onClick={onLanguage}
          aria-label={t('site.menu.language', { language })}
          className={SITE_MENU_ROW_CLASS}
        >
          <Languages className="size-5 text-text-2" aria-hidden />
          <span className="flex-1">{language}</span>
          <ChevronRight className="size-4 text-text-2" aria-hidden />
        </button>
        <Link
          href={HOME_ROUTE}
          onClick={onNavigate}
          className={SITE_MENU_ROW_CLASS}
        >
          <SiteLogo />
          <span className="flex-1">{t('site.menu.home')}</span>
          <ChevronRight className="size-4 text-text-2" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
