'use client';

import { ChevronLeft } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { SITE_MENU_ROW_CLASS } from '@/constants/ui';
import { LanguageOptions } from './LanguageOptions';

export function SiteMenuLanguage({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation('common');

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={onBack}
        className={`${SITE_MENU_ROW_CLASS} font-semibold`}
      >
        <ChevronLeft className="size-5 text-text-2" aria-hidden />
        {t('language.title')}
      </button>
      <LanguageOptions />
    </div>
  );
}
