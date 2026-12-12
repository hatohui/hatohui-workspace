import type { LucideIcon } from 'lucide-react';

export function SignInStateIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-9 items-center justify-center rounded-full bg-sunken">
      <Icon className="size-4" aria-hidden />
    </span>
  );
}
