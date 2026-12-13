'use client';

import { useRef, type KeyboardEvent } from 'react';
import { cn } from '@hatohui/ui';

export type BuilderTab = 'questions' | 'stages';

/** Underlined tabs for the parts of a form: questions, stages and payments. */
export function OrderFormTabs({
  label,
  value,
  tabs,
  panelId,
  onChange,
}: {
  label: string;
  value: BuilderTab;
  tabs: readonly { value: BuilderTab; label: string }[];
  panelId: string;
  onChange: (value: BuilderTab) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (event: KeyboardEvent, index: number) => {
    const step =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    onChange(tabs[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex gap-6 overflow-x-auto border-b border-edge"
    >
      {tabs.map((tab, index) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`${panelId}-${tab.value}`}
            aria-selected={active}
            aria-controls={panelId}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(event) => onKey(event, index)}
            className={cn(
              '-mb-px flex min-h-11 shrink-0 cursor-pointer items-center border-b-2 text-[15px] whitespace-nowrap transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
              active
                ? 'border-primary font-semibold text-foreground'
                : 'border-transparent text-text-2 hover:text-foreground',
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
