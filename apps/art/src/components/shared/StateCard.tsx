'use client';

import type { ReactNode } from 'react';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';

export function StateCard({
  title,
  body,
  action,
  icon,
  className,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        CARD_CLASS,
        'flex min-h-80 flex-col items-center justify-center gap-4 px-6 py-16 text-center lg:min-h-[32rem]',
        className,
      )}
    >
      {icon && (
        <span className="flex size-12 items-center justify-center rounded-full bg-sunken text-text-2">
          {icon}
        </span>
      )}
      <div className="space-y-1.5">
        <h2 className="font-serif text-[28px] leading-tight font-semibold">
          {title}
        </h2>
        {body && (
          <p className="mx-auto max-w-md text-[15px] text-text-2">{body}</p>
        )}
      </div>
      {action}
    </div>
  );
}
