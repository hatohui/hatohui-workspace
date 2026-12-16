'use client';

import { Lock, Mail } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionOpeningDto } from '@hatohui/models';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Spinner,
  cn,
} from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useOpeningText } from '@/hooks/useOpeningText';

/** Asks before closing: closing declines every request still waiting. A
 * dialog on a wide screen, a bottom sheet on a phone. */
export function OpeningCloseConfirm({
  opening,
  open,
  declineEmailOn,
  isClosing,
  closeFailed,
  onOpenChange,
  onConfirm,
}: {
  opening: CommissionOpeningDto;
  open: boolean;
  declineEmailOn: boolean;
  isClosing: boolean;
  closeFailed: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation('art');
  const text = useOpeningText();
  const isDesktop = useIsDesktop();
  const waiting = opening.pendingCount;

  const title = t('app.openings.confirm.title', { name: text.title(opening) });
  const body =
    waiting > 0
      ? t('app.openings.confirm.body', { count: waiting })
      : t('app.openings.confirm.bodyNone');

  const content = (
    <>
      {waiting > 0 && (
        <p className="flex items-start gap-2.5 rounded-lg bg-sunken px-3.5 py-3 text-[14px] text-text-2">
          <Mail aria-hidden className="mt-0.5 size-4 shrink-0" />
          {declineEmailOn
            ? t('app.openings.confirm.emailOn')
            : t('app.openings.confirm.emailOff')}
        </p>
      )}
      {closeFailed && (
        <p role="alert" className="text-[14px] text-destructive">
          {t('app.openings.confirm.failed')}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
        <Button
          type="button"
          disabled={isClosing}
          onClick={onConfirm}
          className={cn(PRIMARY_BUTTON_CLASS, 'w-full sm:w-auto')}
        >
          {isClosing ? (
            <Spinner className="size-4" />
          ) : (
            <Lock aria-hidden className="size-4" />
          )}
          {waiting > 0
            ? t('app.openings.confirm.closeAndDecline', { count: waiting })
            : t('app.openings.confirm.close')}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isClosing}
          onClick={() => onOpenChange(false)}
          className={cn(OUTLINE_BUTTON_CLASS, 'w-full sm:w-auto')}
        >
          {t('app.openings.confirm.keepOpen')}
        </Button>
      </div>
    </>
  );

  if (isDesktop === false) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          closeLabel={t('app.openings.confirm.keepOpen')}
        >
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>{body}</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 px-5 pb-6">{content}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-md rounded-xl">
        <DialogHeader>
          <DialogTitle className="font-sans text-[18px] font-semibold">
            {title}
          </DialogTitle>
          <DialogDescription className="text-[15px] text-text-2">
            {body}
          </DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}
