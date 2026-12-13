'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionDetailDto } from '@hatohui/models';
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  cn,
} from '@hatohui/ui';
import { EMAIL_CONTACT_PLATFORM } from '@/constants/commission';
import { OUTLINE_BUTTON_CLASS, POPOVER_CLASS } from '@/constants/ui';

/** Mail the client, or show where else they asked to be reached. */
export function ArtistOrderContactButton({
  commission,
}: {
  commission: CommissionDetailDto;
}) {
  const { t } = useTranslation('art');
  const [copied, setCopied] = useState(false);
  const label = t('commission.artistOrder.message', {
    name: commission.clientName,
  });
  const platform = commission.contactPlatform;
  const value = commission.contactValue ?? commission.contactHandle;

  if (!platform || platform === EMAIL_CONTACT_PLATFORM || !value) {
    return (
      <Button asChild variant="outline" className={OUTLINE_BUTTON_CLASS}>
        <a href={`mailto:${commission.clientEmail}`}>{label}</a>
      </Button>
    );
  }

  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
  };

  return (
    <Popover onOpenChange={() => setCopied(false)}>
      <PopoverTrigger asChild>
        <Button variant="outline" className={OUTLINE_BUTTON_CLASS}>
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className={cn(POPOVER_CLASS, 'w-72 p-3')}>
        <p className="text-[13px] text-text-2">{platform}</p>
        <div className="mt-1 flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">
            {value}
          </p>
          <Button
            variant="outline"
            size="icon"
            onClick={() => void copy()}
            aria-label={t('commission.artistOrder.copyContact')}
            className="size-11 shrink-0 rounded-lg border-control bg-field shadow-none"
          >
            {copied ? (
              <Check aria-hidden className="size-4" />
            ) : (
              <Copy aria-hidden className="size-4" />
            )}
          </Button>
        </div>
        <a
          href={`mailto:${commission.clientEmail}`}
          className="mt-2 flex min-h-11 items-center text-[15px] font-semibold text-accent-foreground underline-offset-4 hover:underline"
        >
          {t('commission.artistOrder.emailInstead')}
        </a>
        <span role="status" className="sr-only">
          {copied ? t('commission.artistOrder.copied') : ''}
        </span>
      </PopoverContent>
    </Popover>
  );
}
