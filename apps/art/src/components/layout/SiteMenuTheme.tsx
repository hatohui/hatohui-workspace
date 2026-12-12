'use client';

import { useTranslation } from '@hatohui/i18n';
import { THEME_MODES, useTheme } from '@hatohui/libs';
import { cn } from '@hatohui/ui';
import { SITE_MENU_THEME_ICONS } from '@/constants/navigation';

export function SiteMenuTheme() {
  const { t } = useTranslation('common');
  const { mode, setMode } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label={t('theme.label')}
      className="grid h-11 grid-cols-3 rounded-lg bg-edge/70 p-1 text-[13px] shadow-[inset_0_1px_2px_rgb(31_26_22/0.12)] dark:bg-sunken"
    >
      {THEME_MODES.map((option) => {
        const Icon = SITE_MENU_THEME_ICONS[option];
        const isSelected = option === mode;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => setMode(option)}
            className={cn(
              'flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
              isSelected
                ? 'bg-surface font-semibold text-foreground shadow-card'
                : 'text-text-2 hover:text-foreground',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {t(`theme.modes.${option}`)}
          </button>
        );
      })}
    </div>
  );
}
