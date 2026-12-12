'use client';

import { cn } from '@hatohui/ui';

export type GallerySection = 'assets' | 'projects';

const SECTIONS: GallerySection[] = ['assets', 'projects'];

export function GallerySectionTabs({
  active,
  onChange,
  labels,
  groupLabel,
  className,
}: {
  active: GallerySection;
  onChange: (section: GallerySection) => void;
  labels: Record<GallerySection, string>;
  groupLabel: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={groupLabel}
      className={cn(
        'grid h-11 grid-cols-2 rounded-lg bg-edge/70 p-1 text-[15px] shadow-[inset_0_1px_2px_rgb(31_26_22/0.12)] dark:bg-sunken',
        className,
      )}
    >
      {SECTIONS.map((section) => (
        <button
          key={section}
          type="button"
          aria-pressed={active === section}
          onClick={() => onChange(section)}
          className={cn(
            'min-w-24 cursor-pointer rounded-md px-4 transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
            active === section
              ? 'bg-surface font-semibold text-foreground shadow-card'
              : 'text-text-2 hover:text-foreground',
          )}
        >
          {labels[section]}
        </button>
      ))}
    </div>
  );
}
