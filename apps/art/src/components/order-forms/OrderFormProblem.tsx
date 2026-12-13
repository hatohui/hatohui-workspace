import type { ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';

/** A short fix-it note under the box it is about. */
export function OrderFormProblem({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <p
      id={id}
      className="flex items-start gap-1.5 text-[13px] leading-snug text-destructive"
    >
      <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
