'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Avatar,
  cn,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@hatohui/ui';
import { useAppNav } from '@/hooks/useAppNav';
import { useArtistShellStatus } from '@/hooks/useArtistShellStatus';
import { ShellStatusDot } from './ShellStatusDot';

/** On phones: a bar with the menu, who you are and whether you're open. */
export function AppMobileNav() {
  const { t } = useTranslation('art');
  const navItems = useAppNav();
  const { user, status } = useArtistShellStatus();
  const [open, setOpen] = useState(false);

  if (navItems.length < 2) return null;

  return (
    <nav
      aria-label={t('app.nav.menu')}
      className="flex min-h-14 items-center gap-2 bg-night px-2 text-night-foreground md:hidden"
    >
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('app.nav.menu')}
        onClick={() => setOpen(true)}
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-night-foreground/8 focus-visible:ring-[3px] focus-visible:ring-night-accent/50 focus-visible:outline-none"
      >
        <Menu aria-hidden className="size-5" />
      </button>
      {user && (
        <Avatar
          src={user.avatarUrl}
          alt=""
          className="size-8 shrink-0 ring-1 ring-night-foreground/20"
        />
      )}
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">
        {user?.name}
      </span>
      {status && (
        <span
          className="nums flex shrink-0 items-center gap-1.5 pr-2 text-[14px] text-night-muted"
          title={status.label}
        >
          <ShellStatusDot open={status.isOpen} />
          <span aria-hidden>{status.short}</span>
          <span className="sr-only">{status.label}</span>
        </span>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" closeLabel={t('app.requests.panel.close')}>
          <SheetHeader>
            <SheetTitle>{t('app.nav.menu')}</SheetTitle>
          </SheetHeader>
          <SheetBody className="p-3">
            <ul className="space-y-0.5">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'flex min-h-12 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none [&_svg]:size-5 [&_svg]:shrink-0',
                      item.active
                        ? 'bg-tint-coral font-semibold text-tint-coral-foreground'
                        : 'hover:bg-sunken',
                    )}
                  >
                    {item.icon}
                    <span className="min-w-0 flex-1 truncate">
                      {item.label}
                    </span>
                    {item.badge ? (
                      <span className="nums inline-flex min-w-6 justify-center rounded-full bg-primary px-1.5 text-[13px] font-semibold text-primary-foreground">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
