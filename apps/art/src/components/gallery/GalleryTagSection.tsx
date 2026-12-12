'use client';

import type { ReactNode } from 'react';
import type { TagSuggestionDto } from '@hatohui/models';
import { GalleryTagChip } from './GalleryTagChip';

export function GalleryTagSection({
  title,
  tags,
  isPicked = false,
  onToggle,
  action,
  footer,
}: {
  title: string;
  tags: TagSuggestionDto[];
  isPicked?: boolean;
  onToggle: (name: string) => void;
  action?: ReactNode;
  footer?: ReactNode;
}) {
  if (tags.length === 0) return null;

  return (
    <section className="space-y-2">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h3 className="font-sans text-[13px] font-semibold tracking-normal text-text-2">
          {title}
        </h3>
        {action}
      </div>
      <ul className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <li key={tag.name} className="max-w-full">
            <GalleryTagChip
              name={tag.name}
              count={tag.usageCount}
              isPicked={isPicked}
              onToggle={() => onToggle(tag.name)}
            />
          </li>
        ))}
      </ul>
      {footer}
    </section>
  );
}
