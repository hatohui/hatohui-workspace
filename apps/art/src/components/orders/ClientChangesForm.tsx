'use client';

import { useId } from 'react';
import { ImagePlus, Send, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Spinner, Textarea, cn } from '@hatohui/ui';
import { CommentAttachmentPreviews } from '@/components/shared/CommentAttachmentPreviews';
import {
  CARD_CLASS,
  PRIMARY_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';
import type { AttachmentUploader } from '@/hooks/useAttachmentUpload';
import {
  useCommentComposer,
  type CommentInput,
} from '@/hooks/useCommentComposer';

/** What the client wants changed on a post that asked for their OK. */
export function ClientChangesForm({
  artistName,
  upload,
  onSend,
  onClose,
}: {
  artistName: string;
  upload: AttachmentUploader;
  onSend: (input: CommentInput) => Promise<unknown>;
  onClose: () => void;
}) {
  const { t } = useTranslation('art');
  const id = useId();
  const composer = useCommentComposer(onSend, upload);

  return (
    <form
      aria-labelledby={`${id}-title`}
      className={cn(CARD_CLASS, 'space-y-3 px-5 py-5 sm:px-6')}
      onSubmit={(event) => {
        event.preventDefault();
        void composer.send();
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-[17px] font-semibold">
          <label htmlFor={`${id}-body`}>{t('orders.page.changes.title')}</label>
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label={t('orders.page.changes.close')}
          className="-mr-2 size-11 rounded-lg"
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      <div className="space-y-3 rounded-lg border border-control bg-field px-3.5 py-3 focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/30">
        <Textarea
          id={`${id}-body`}
          autoFocus
          rows={3}
          value={composer.body}
          onChange={(event) => composer.setBody(event.target.value)}
          onPaste={composer.inline.onPaste}
          onDrop={composer.inline.onDrop}
          className="field-sizing-content max-h-72 min-h-20 resize-none border-0 bg-transparent p-0 text-[15px] shadow-none focus-visible:ring-0 md:text-[15px] dark:bg-transparent"
        />
        <CommentAttachmentPreviews previews={composer.previews} />
      </div>
      {composer.hasFailed && (
        <p role="alert" className="text-[13px] text-destructive">
          {t('comments.sendFailed')}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          asChild
          variant="ghost"
          className={cn(
            QUIET_BUTTON_CLASS,
            '-ml-3 cursor-pointer text-text-2 has-[:disabled]:pointer-events-none has-[:disabled]:opacity-50',
          )}
        >
          <label>
            <ImagePlus aria-hidden />
            {t('orders.page.changes.addPictures')}
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={!composer.canAttach}
              onChange={(event) => {
                composer.attach(Array.from(event.target.files ?? []));
                event.target.value = '';
              }}
            />
          </label>
        </Button>
        <Button
          type="submit"
          disabled={!composer.canSend}
          className={PRIMARY_BUTTON_CLASS}
        >
          {composer.isBusy ? <Spinner /> : <Send aria-hidden />}
          {artistName
            ? t('orders.page.changes.sendTo', { name: artistName })
            : t('orders.page.changes.send')}
        </Button>
      </div>
    </form>
  );
}
