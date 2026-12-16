'use client';

import { ChevronDown } from 'lucide-react';
import { cn } from '@hatohui/ui';
import { Markdown } from '@/components/shared/Markdown';
import { CARD_CLASS } from '@/constants/ui';

export function FaqItem({
  question,
  answer,
  defaultOpen = false,
}: {
  question: string;
  answer: string;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className={cn(CARD_CLASS, 'group')}>
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 text-[15px] font-semibold focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:px-6 [&::-webkit-details-marker]:hidden">
        {question}
        <ChevronDown
          className="size-5 shrink-0 text-text-2 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <Markdown className="max-w-prose px-5 pb-5 text-[15px] leading-relaxed text-text-2 sm:px-6">
        {answer}
      </Markdown>
    </details>
  );
}
