'use client';

import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useAuth, useConfirmLogout } from '@hatohui/libs';
import {
  Avatar,
  ConfirmDialog,
  Popover,
  PopoverContent,
  PopoverTrigger,
  cn,
} from '@hatohui/ui';
import { POPOVER_CLASS } from '@/constants/ui';
import { useSiteMenu } from '@/hooks/useSiteMenu';
import { SiteMenuMain } from './SiteMenuMain';
import { SiteMenuLanguage } from './SiteMenuLanguage';

export function SiteMenu({ className }: { className?: string }) {
  const { t } = useTranslation('art');
  const { t: tCommon } = useTranslation('common');
  const { user } = useAuth();
  const menu = useSiteMenu();
  const logout = useConfirmLogout();

  return (
    <div className={className}>
      <Popover open={menu.isOpen} onOpenChange={menu.onOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={
              user
                ? tCommon('auth.loggedInAs', { name: user.name })
                : t('site.menu.label')
            }
            className="group -mr-1 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none"
          >
            <span
              className={cn(
                'flex size-9 items-center justify-center overflow-hidden rounded-full border-2 bg-field transition-[border-color,box-shadow] group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50',
                menu.isOpen ? 'border-primary' : 'border-control/50',
              )}
            >
              {user ? (
                <Avatar
                  src={user.avatarUrl}
                  alt={user.name}
                  className="size-full bg-tint-coral text-[13px] text-accent-foreground"
                />
              ) : (
                <MoreHorizontal className="size-[18px]" aria-hidden />
              )}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={8}
          className={cn(POPOVER_CLASS, 'w-[min(calc(100vw-1rem),18.5rem)] p-2')}
        >
          {menu.view === 'language' ? (
            <SiteMenuLanguage onBack={menu.showMain} />
          ) : (
            <SiteMenuMain
              onNavigate={menu.close}
              onLanguage={menu.showLanguage}
              onSignOut={() => {
                menu.close();
                logout.requestLogout();
              }}
            />
          )}
        </PopoverContent>
      </Popover>
      {menu.isOpen &&
        createPortal(
          <div aria-hidden className="fixed inset-0 z-30 bg-night/40" />,
          document.body,
        )}
      <ConfirmDialog
        open={logout.confirming}
        title={tCommon('auth.logoutConfirmTitle')}
        description={tCommon('auth.logoutConfirmDescription')}
        cancelLabel={tCommon('auth.logoutConfirmCancel')}
        confirmLabel={tCommon('auth.logoutConfirmSubmit')}
        onCancel={logout.cancelLogout}
        onConfirm={() => void logout.confirmLogout()}
      />
    </div>
  );
}
