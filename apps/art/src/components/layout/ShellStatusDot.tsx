import { cn } from '@hatohui/ui';

/** Coral while commissions are open, a quiet ring while they're not. */
export function ShellStatusDot({ open }: { open: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'size-2 shrink-0 rounded-full',
        open ? 'bg-night-accent' : 'border border-night-muted',
      )}
    />
  );
}
