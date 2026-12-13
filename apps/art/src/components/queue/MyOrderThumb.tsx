import Image from 'next/image';
import { Palette } from 'lucide-react';
import { cn } from '@hatohui/ui';

export function MyOrderThumb({
  src,
  sizes,
  className,
}: {
  src: string | null;
  sizes: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sunken text-text-2',
        className,
      )}
    >
      {src ? (
        <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
      ) : (
        <Palette className="size-5" aria-hidden />
      )}
    </span>
  );
}
