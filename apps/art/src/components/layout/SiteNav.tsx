'use client';

import Link from 'next/link';
import { LoaderCircle } from 'lucide-react';
import { cn } from '@hatohui/ui';
import { useSiteNav } from '@/hooks/useSiteNav';

export function SiteNav({ className }: { className?: string }) {
  const items = useSiteNav();

  return (
    <nav className={cn('flex gap-1 text-sm md:items-center', className)}>
      {items.map(
        ({ key, icon: Icon, href, label, isActive, isPending, onNavigate }) => (
          <Link
            key={key}
            href={href}
            onClick={onNavigate}
            aria-busy={isPending || undefined}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex min-h-12 min-w-0 flex-auto flex-col items-center justify-center gap-0.5 rounded-lg px-2.5 text-xs whitespace-nowrap transition-colors duration-200 md:min-h-9 md:flex-none md:flex-row md:gap-2 md:rounded-md md:px-3 md:text-sm',
              'font-medium',
              isActive
                ? 'bg-primary text-primary-foreground shadow-soft'
                : 'text-text-2 hover:bg-accent/50 hover:text-accent-foreground',
            )}
          >
            {isPending ? (
              <LoaderCircle
                className="size-4 shrink-0 animate-spin"
                aria-hidden
              />
            ) : (
              <Icon className="size-4 shrink-0" aria-hidden />
            )}
            <span className="truncate">{label}</span>
          </Link>
        ),
      )}
    </nav>
  );
}
