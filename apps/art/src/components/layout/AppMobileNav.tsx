'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  cn,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@hatohui/ui';
import { useAppNav } from '@/hooks/useAppNav';

/** On phones: the page you're on, one tap from every other page. */
export function AppMobileNav() {
  const { t } = useTranslation('art');
  const navItems = useAppNav();
  const [open, setOpen] = useState(false);
  const current = navItems.find((item) => item.active) ?? navItems[0];

  if (navItems.length < 2 || !current) return null;

  return (
    <nav aria-label={t('app.nav.menu')} className="mb-5 md:hidden">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border border-control bg-field px-3 text-left text-[15px] font-semibold focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none [&_svg]:size-4 [&_svg]:shrink-0"
      >
        <span aria-hidden className="text-accent-foreground">
          {current.icon}
        </span>
        <span className="min-w-0 flex-1 truncate">{current.label}</span>
        <ChevronDown aria-hidden className="text-text-2" />
      </button>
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
                    {item.label}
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
