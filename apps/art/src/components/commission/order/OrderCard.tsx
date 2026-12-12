import type { ReactNode } from 'react';
import { cn } from '@hatohui/ui';
import { CARD_CLASS, CARD_TITLE_CLASS } from '@/constants/ui';

export function OrderCard({
  title,
  aside,
  as: Tag = 'section',
  className,
  children,
}: {
  title?: string;
  aside?: ReactNode;
  as?: 'section' | 'fieldset';
  className?: string;
  children: ReactNode;
}) {
  const Heading = Tag === 'fieldset' ? 'legend' : 'h2';

  return (
    <Tag className={cn(CARD_CLASS, 'min-w-0 p-5 sm:p-6', className)}>
      {(title || aside) && (
        <div className="mb-4 flex min-h-6 float-left w-full items-center justify-between gap-3">
          {title && <Heading className={CARD_TITLE_CLASS}>{title}</Heading>}
          {aside}
        </div>
      )}
      <div className="clear-both space-y-3">{children}</div>
    </Tag>
  );
}
