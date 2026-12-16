'use client';

import Link from 'next/link';
import { ExternalLink, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Avatar,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarNavItem,
  SidebarToggle,
  cn,
  useSidebarContext,
} from '@hatohui/ui';
import { useAppNav, type AppNavItem } from '@/hooks/useAppNav';
import { useArtistShellStatus } from '@/hooks/useArtistShellStatus';
import { HOME_ROUTE } from '@/constants/navigation';
import { ShellStatusDot } from './ShellStatusDot';

const ROW_CLASS =
  'min-h-11 rounded-lg text-[15px] focus-visible:ring-[3px] focus-visible:ring-night-accent/50 focus-visible:outline-none';
const IDLE_CLASS =
  'text-night-muted hover:bg-night-foreground/8 hover:text-night-foreground';
const ACTIVE_CLASS =
  'bg-night-foreground/10 font-semibold text-night-foreground shadow-[inset_3px_0_0_var(--night-accent)] hover:bg-night-foreground/10';

function NavRow({ item }: { item: AppNavItem }) {
  return (
    <SidebarNavItem
      as={Link}
      href={item.href}
      active={item.active}
      icon={item.icon}
      badge={
        item.badge ? (
          <span className="nums inline-flex min-w-6 justify-center rounded-full bg-night-foreground/12 px-1.5 text-[13px] font-semibold text-night-foreground">
            {item.badge}
          </span>
        ) : undefined
      }
      className={cn(ROW_CLASS, item.active ? ACTIVE_CLASS : IDLE_CLASS)}
    >
      {item.label}
    </SidebarNavItem>
  );
}

function SidebarIdentity() {
  const { t } = useTranslation('art');
  const { collapsed } = useSidebarContext();
  const { user, status } = useArtistShellStatus();

  return (
    <div
      className={cn(
        'flex min-w-0 flex-1 items-center gap-3',
        collapsed && 'sr-only',
      )}
    >
      {user && (
        <Avatar
          src={user.avatarUrl}
          alt=""
          className="size-9 shrink-0 ring-1 ring-night-foreground/20"
        />
      )}
      <div className="min-w-0">
        <p className="truncate text-[15px] font-semibold">
          {user?.name ?? t('app.nav.menu')}
        </p>
        {status && (
          <p className="flex items-center gap-1.5 text-[13px] text-night-muted">
            <ShellStatusDot open={status.isOpen} />
            <span className="truncate">{status.label}</span>
          </p>
        )}
      </div>
    </div>
  );
}

export function AppSidebar() {
  const { t } = useTranslation('art');
  const navItems = useAppNav();

  return (
    <Sidebar
      defaultCollapsed={false}
      className="hidden border-r-0 bg-night text-night-foreground md:flex"
    >
      <SidebarHeader className="h-auto min-h-16 border-b-0 px-3 pt-4 pb-2">
        <SidebarIdentity />
        <SidebarToggle
          labelExpand={t('app.nav.toggle')}
          labelCollapse={t('app.nav.toggle')}
          iconExpand={<PanelLeftOpen className="size-5" />}
          iconCollapse={<PanelLeftClose className="size-5" />}
          className="size-11 text-night-muted hover:bg-night-foreground/8 hover:text-night-foreground focus-visible:ring-[3px] focus-visible:ring-night-accent/50 focus-visible:outline-none"
        />
      </SidebarHeader>
      <SidebarContent className="gap-0.5 px-3">
        {navItems
          .filter((item) => item.placement === 'main')
          .map((item) => (
            <NavRow key={item.href} item={item} />
          ))}
      </SidebarContent>
      <SidebarFooter className="space-y-0.5 border-t-0 px-3 pb-4">
        {navItems
          .filter((item) => item.placement === 'footer')
          .map((item) => (
            <NavRow key={item.href} item={item} />
          ))}
        <SidebarNavItem
          as={Link}
          href={HOME_ROUTE}
          icon={<ExternalLink />}
          className={cn(ROW_CLASS, IDLE_CLASS)}
        >
          {t('app.nav.viewPage')}
        </SidebarNavItem>
      </SidebarFooter>
    </Sidebar>
  );
}
