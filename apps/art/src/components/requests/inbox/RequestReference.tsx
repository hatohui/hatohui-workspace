'use client';

import { useState } from 'react';
import { ImageIcon, LinkIcon } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Tooltip, TooltipContent, TooltipTrigger, cn } from '@hatohui/ui';
import { referenceHost } from '@/lib/requests-inbox';

/// The first reference: a picture, or a tile naming the site when the
/// client pasted a link.
export function RequestReference({
  url,
  className,
  showHost = true,
}: {
  url: string | null;
  className?: string;
  showHost?: boolean;
}) {
  const { t } = useTranslation('art');
  const [failed, setFailed] = useState(false);
  const tile = cn(
    'relative z-10 flex shrink-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg bg-sunken text-text-2',
    className,
  );

  if (!url) {
    return (
      <span className={tile} aria-hidden>
        <ImageIcon className="size-5" />
      </span>
    );
  }

  if (failed) {
    const host = referenceHost(url);
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            aria-label={t('app.inbox.card.reference', { host })}
            className={cn(
              tile,
              'hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
            )}
          >
            <LinkIcon className="size-5" aria-hidden />
            {showHost && (
              <span className="max-w-full truncate px-2 text-[13px]">
                {host}
              </span>
            )}
          </a>
        </TooltipTrigger>
        <TooltipContent>{url}</TooltipContent>
      </Tooltip>
    );
  }

  // Client uploads and pasted links share one list, so a failed load is
  // how a link shows itself.
  return (
    <img
      src={url}
      alt=""
      className={cn('shrink-0 rounded-lg bg-sunken object-cover', className)}
      onError={() => setFailed(true)}
    />
  );
}
