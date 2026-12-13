'use client';

import { useState } from 'react';
import { Check, Lock, MoreHorizontal, Trash2 } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionProgressDto } from '@hatohui/models';
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RichTextView,
  cn,
} from '@hatohui/ui';
import { CommentThread } from '@/components/shared/CommentThread';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Markdown } from '@/components/shared/Markdown';
import { SeenStatus } from '@/components/shared/SeenStatus';
import { OrderPostImages } from '@/components/orders/OrderPostImages';
import { CARD_CLASS, POPOVER_CLASS, SITE_MENU_ROW_CLASS } from '@/constants/ui';
import type { AttachmentUploader } from '@/hooks/useAttachmentUpload';
import type { CommentInput } from '@/hooks/useCommentComposer';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { updateSeenState } from '@/lib/seenState';

const PILL_CLASS =
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-medium';

export function OrderUpdatePostCard({
  post,
  clientName,
  upload,
  onRemove,
  onComment,
}: {
  post: CommissionProgressDto;
  clientName: string;
  upload: AttachmentUploader;
  onRemove: () => Promise<unknown>;
  onComment: (input: CommentInput) => Promise<unknown>;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isClient = post.visibility === 'CLIENT';
  const title = post.title || t('commission.artistOrder.post.untitled');

  return (
    <li>
      <article
        aria-label={title}
        className={cn(CARD_CLASS, 'space-y-3 px-5 py-5 sm:px-6')}
      >
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-[17px] font-semibold">{title}</h3>
          {post.isFinal && (
            <span
              className={cn(
                PILL_CLASS,
                'bg-tint-coral text-tint-coral-foreground',
              )}
            >
              {t('commission.artistOrder.post.final')}
            </span>
          )}
          {isClient && post.requestsApproval && (
            <span
              className={cn(
                PILL_CLASS,
                post.approvedAt
                  ? 'bg-tint-coral text-tint-coral-foreground'
                  : 'bg-sunken text-text-2',
              )}
            >
              {post.approvedAt && <Check aria-hidden className="size-3.5" />}
              {t(
                post.approvedAt
                  ? 'commission.artistOrder.post.approved'
                  : 'commission.artistOrder.post.waiting',
                { name: clientName },
              )}
            </span>
          )}
          {!isClient && (
            <span className={cn(PILL_CLASS, 'bg-sunken text-text-2')}>
              <Lock aria-hidden className="size-3.5" />
              {t('commission.artistOrder.onlyYou')}
            </span>
          )}
          <span className="ml-auto flex items-center gap-2">
            <span className="nums text-[13px] text-text-2">
              {format.dateTime(post.createdAt)}
            </span>
            {isClient && (
              <SeenStatus state={updateSeenState(post.seenByClientAt, true)} />
            )}
            <Popover open={menuOpen} onOpenChange={setMenuOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('commission.artistOrder.post.more', { title })}
                  className="-mr-2 size-11 rounded-lg"
                >
                  <MoreHorizontal aria-hidden className="size-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className={cn(POPOVER_CLASS, 'w-48')}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmOpen(true);
                  }}
                  className={cn(SITE_MENU_ROW_CLASS, 'text-destructive')}
                >
                  <Trash2 aria-hidden className="size-4" />
                  {t('commission.artistOrder.post.delete')}
                </button>
              </PopoverContent>
            </Popover>
          </span>
        </header>
        {post.description && <Markdown>{post.description}</Markdown>}
        {post.body && (
          <RichTextView value={post.body} className="text-[15px]" />
        )}
        <OrderPostImages images={post.images} />
        {isClient && (
          <CommentThread
            comments={post.comments}
            viewerRole="ARTIST"
            showReceipts
            upload={upload}
            onAdd={onComment}
          />
        )}
      </article>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('commission.artistOrder.post.deleteTitle', { title })}
        description={t('commission.artistOrder.post.deleteBody')}
        confirmLabel={t('commission.artistOrder.post.delete')}
        cancelLabel={t('commission.artistOrder.keep')}
        onConfirm={() => void onRemove()}
      />
    </li>
  );
}
