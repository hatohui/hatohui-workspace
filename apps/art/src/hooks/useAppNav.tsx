'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import {
  CalendarDays,
  CircleHelp,
  ClipboardList,
  FileText,
  FolderKanban,
  Images,
  Inbox,
  LayoutDashboard,
  ListChecks,
  Settings,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useAuth } from '@hatohui/libs';
import { useCommissionInboxCounts } from '@hatohui/models';

export interface AppNavItem {
  href: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  placement: 'main' | 'footer';
  /** A count that needs the artist, like requests waiting. */
  badge?: number;
}

export function useAppNav(): AppNavItem[] {
  const { t } = useTranslation('art');
  const { user } = useAuth();
  const pathname = usePathname() ?? '';
  const counts = useCommissionInboxCounts({
    query: { enabled: Boolean(user?.isArtist) },
  });
  const pending = counts.data?.data.pending ?? 0;

  const item = (
    href: string,
    labelKey: string,
    icon: ReactNode,
    placement: AppNavItem['placement'] = 'main',
  ): AppNavItem => ({
    href,
    label: t(`app.nav.${labelKey}`),
    icon,
    placement,
    active: href === '/app' ? pathname === href : pathname.startsWith(href),
  });

  const home = item('/app', 'dashboard', <LayoutDashboard />);
  if (!user?.isArtist) return [home];

  return [
    home,
    { ...item('/app/requests', 'requests', <Inbox />), badge: pending },
    item('/app/commissions', 'commissions', <ClipboardList />),
    item('/app/openings', 'openings', <CalendarDays />),
    item('/app/order-forms', 'orderForms', <ListChecks />),
    item('/app/terms', 'terms', <FileText />),
    item('/app/gallery', 'gallery', <Images />),
    item('/app/projects', 'projects', <FolderKanban />),
    item('/app/groups', 'groups', <UsersRound />),
    item('/app/about', 'about', <Sparkles />),
    item('/app/faq', 'faq', <CircleHelp />),
    item('/app/configure', 'configure', <Settings />, 'footer'),
  ];
}
