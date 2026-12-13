'use client';

import { Check, Clock } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { RichTextView, cn } from '@hatohui/ui';
import type { OrderUpdatePostData } from '@/hooks/useOrderUpdates';
import type { CommentInput } from '@/hooks/useCommentComposer';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { CommentThread } from '@/components/shared/CommentThread';
import { Markdown } from '@/components/shared/Markdown';
import { PreviewableImage } from '@/components/shared/PreviewableImage';
import { CARD_CLASS } from '@/constants/ui';
import type { AttachmentUploader } from '@/hooks/useAttachmentUpload';
import { inSentence } from '@/lib/client-order';

export function OrderUpdatePost({
  post,
  upload,
  onComment,
}: {
  post: OrderUpdatePostData;
  upload: AttachmentUploader;
  onComment: (input: CommentInput) => Promise<unknown>;
}) {
  const { t, i18n } = useTranslation('art');
  const format = useCommissionFormatters();
  const title = post.title ?? t('orders.page.now.update');

  return (
    <li>
      <article
        aria-label={title}
        className={cn(CARD_CLASS, 'space-y-4 px-5 py-5 sm:px-6')}
      >
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-[17px] font-semibold">{title}</h3>
          {post.isNew && (
            <span className="rounded-full bg-tint-coral px-2 py-0.5 text-[13px] font-medium text-tint-coral-foreground">
              {t('comments.new')}
            </span>
          )}
          <time
            dateTime={post.date}
            className="nums ml-auto text-[13px] text-text-2"
          >
            {format.shortDate(post.date)}
          </time>
        </header>
        {post.description && <Markdown>{post.description}</Markdown>}
        {post.body &&
          (post.isRequest ? (
            <div className="border-l-2 border-primary pl-4">
              <p className="text-[13px] font-semibold text-text-2">
                {t('orders.page.yourIdea')}
              </p>
              <RichTextView value={post.body} className="text-[15px]" />
            </div>
          ) : (
            <RichTextView value={post.body} className="text-[15px]" />
          ))}
        <PostImages images={post.images} small={post.isRequest} />
        {post.approval &&
          (post.approval.approvedAt ? (
            <p className="nums flex items-center gap-2 text-[14px] text-accent-foreground">
              <Check aria-hidden className="size-4 shrink-0" />
              {t('orders.page.approvedOn', {
                title: inSentence(title, i18n.language),
                date: format.shortDate(post.approval.approvedAt),
              })}
            </p>
          ) : (
            <p className="flex items-center gap-2 text-[14px] text-accent-foreground">
              <Clock aria-hidden className="size-4 shrink-0" />
              {t('orders.page.progress.waitingForOk')}
            </p>
          ))}
        <CommentThread
          comments={post.comments}
          viewerRole="CLIENT"
          upload={upload}
          onAdd={onComment}
        />
      </article>
    </li>
  );
}

function PostImages({ images, small }: { images: string[]; small: boolean }) {
  if (images.length === 0) return null;
  return (
    <div
      className={cn(
        'grid gap-2',
        small ? 'grid-cols-3 sm:max-w-sm' : 'grid-cols-2 sm:max-w-xl',
      )}
    >
      {images.map((url) => (
        <PreviewableImage
          key={url}
          src={url}
          className="block"
          imageClassName={cn(
            'w-full rounded-lg object-cover',
            small ? 'aspect-square' : 'aspect-[3/4]',
          )}
        />
      ))}
    </div>
  );
}
