'use client';

import { Send } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Spinner,
} from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';

/** Says who the new version reaches before it goes live. */
export function TermsPublishDialog({
  open,
  number,
  live,
  isPublishing,
  onClose,
  onPublish,
}: {
  open: boolean;
  number: number;
  live: { number: number; orders: number } | null;
  isPublishing: boolean;
  onClose: () => void;
  onPublish: () => void;
}) {
  const { t } = useTranslation('art');
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="bg-surface sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg">
            {t('app.terms.publish.title', { number })}
          </DialogTitle>
          <DialogDescription className="text-[15px] text-text-2">
            {t('app.terms.publish.body', { number })}
            {live && live.orders > 0 && (
              <>
                {' '}
                {t('app.terms.publish.keep', {
                  count: live.orders,
                  number: live.number,
                })}
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className={OUTLINE_BUTTON_CLASS}
          >
            {t('app.terms.publish.cancel')}
          </Button>
          <Button
            type="button"
            disabled={isPublishing}
            onClick={onPublish}
            className={PRIMARY_BUTTON_CLASS}
          >
            {isPublishing ? (
              <Spinner aria-hidden className="size-4" />
            ) : (
              <Send aria-hidden />
            )}
            {isPublishing
              ? t('app.terms.publish.publishing')
              : t('app.terms.publish.confirm')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
