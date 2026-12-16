'use client';

import { RichTextView, cn } from '@hatohui/ui';
import type { TermsSection } from '@/lib/terms';

/** Terms as clients read them: only the sections that are on. */
export function TermsSections({
  sections,
  className,
}: {
  sections: TermsSection[];
  className?: string;
}) {
  return (
    <div className={cn('space-y-5', className)}>
      {sections
        .filter((section) => section.enabled)
        .map((section) => (
          <section key={section.id} className="space-y-1.5">
            <h3 className="text-[16px] font-semibold">{section.title}</h3>
            <RichTextView
              value={section.body}
              className="text-[15px] text-text-2 [&_a]:text-accent-foreground [&_a]:underline"
            />
          </section>
        ))}
    </div>
  );
}
