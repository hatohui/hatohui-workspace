'use client';

import type { CSSProperties } from 'react';
import Image from 'next/image';
import type { AssetDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import { AssetHoverDetails } from '@/components/shared/AssetHoverDetails';

export function OrderExampleTile({
  asset,
  sizes,
  className,
  style,
  onView,
}: {
  asset: AssetDto;
  sizes: string;
  className?: string;
  style?: CSSProperties;
  onView: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={asset.title ?? asset.filename}
      style={style}
      className={cn(
        'group artwork-frame relative block overflow-hidden rounded-xl bg-sunken focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
        className,
      )}
      onClick={onView}
    >
      <Image
        src={asset.thumbnailUrl ?? asset.publicUrl}
        alt=""
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <AssetHoverDetails asset={asset} />
    </button>
  );
}
