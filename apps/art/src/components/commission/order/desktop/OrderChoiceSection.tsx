'use client';

import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@hatohui/ui';
import type { OrderChoiceSection as Section } from '@/hooks/useOrderChoiceSections';

export function OrderChoiceSection({
  section,
  isOpen,
  onToggle,
  role,
  children,
}: {
  section: Section;
  isOpen: boolean;
  onToggle: () => void;
  role: 'radiogroup' | 'group';
  children: ReactNode;
}) {
  const headerId = `order-choice-${section.key}`;
  const panelId = `${headerId}-panel`;

  return (
    <section className="border-b border-edge last:border-b-0">
      <h2>
        <button
          type="button"
          id={headerId}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={onToggle}
          className="-mx-2 flex min-h-16 w-[calc(100%+1rem)] cursor-pointer items-center gap-4 rounded-lg px-2 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span className="flex-1 text-[17px] font-semibold">
            {section.title}
          </span>
          {!isOpen && section.summary && (
            <span className="nums min-w-0 truncate text-[15px] text-text-2">
              {section.summary}
            </span>
          )}
          <ChevronDown
            aria-hidden
            className={cn(
              'size-5 shrink-0 text-text-2 transition-transform',
              isOpen && 'rotate-180',
            )}
          />
        </button>
      </h2>
      {isOpen && (
        <div
          id={panelId}
          role={role}
          aria-labelledby={headerId}
          className="grid grid-cols-2 gap-3 pb-6"
        >
          {children}
        </div>
      )}
    </section>
  );
}
