'use client';

import { Eye } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommentDto } from '@hatohui/models';
import { ImagePreviewProvider } from '@/components/shared/ImagePreviewProvider';
import { CommissionProgressSkeleton } from '@/components/commission/CommissionProgressSkeleton';
import type { useCommissionProgressAdmin } from '@/hooks/useCommissionProgress';
import type { useProgressPostForm } from '@/hooks/useProgressPostForm';
import type { AttachmentUploader } from '@/hooks/useAttachmentUpload';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { clientLastLooked, orderFeed } from '@/lib/order-detail';
import { OrderNoteCard } from './OrderNoteCard';
import { OrderPrivateNote } from './OrderPrivateNote';
import { OrderUpdateComposer } from './OrderUpdateComposer';
import { OrderUpdatePostCard } from './OrderUpdatePostCard';

export function OrderUpdatesSection({
  clientName,
  progress,
  notes,
  form,
  upload,
  defaultTitle,
  canPost,
  onAddNote,
}: {
  clientName: string;
  progress: ReturnType<typeof useCommissionProgressAdmin>;
  notes: CommentDto[];
  form: ReturnType<typeof useProgressPostForm>;
  upload: AttachmentUploader;
  defaultTitle: string | undefined;
  canPost: boolean;
  onAddNote: (body: string) => Promise<unknown>;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const lastLooked = clientLastLooked(progress.items);
  const feed = orderFeed(progress.items, notes);

  return (
    <ImagePreviewProvider>
      <section aria-labelledby="order-updates-title" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pt-3">
          <h2 id="order-updates-title" className="text-xl font-semibold">
            {t('commission.artistOrder.updates.title')}
          </h2>
          {lastLooked && (
            <p className="nums flex items-center gap-1.5 text-[13px] text-text-2">
              <Eye aria-hidden className="size-4" />
              {t('commission.artistOrder.updates.lastLooked', {
                name: clientName,
                when: format.dateTime(lastLooked),
              })}
            </p>
          )}
        </div>

        {canPost && (
          <OrderUpdateComposer
            form={form}
            clientName={clientName}
            defaultTitle={defaultTitle}
          />
        )}

        {progress.isLoading ? (
          <CommissionProgressSkeleton />
        ) : feed.length === 0 ? (
          <p className="rounded-xl bg-sunken px-5 py-4 text-[15px] text-text-2 sm:px-6">
            {t('commission.artistOrder.updates.empty', { name: clientName })}
          </p>
        ) : (
          <ul className="space-y-3">
            {feed.map((item) =>
              item.kind === 'post' ? (
                <OrderUpdatePostCard
                  key={`post-${item.post.id}`}
                  post={item.post}
                  clientName={clientName}
                  upload={upload}
                  onRemove={() => progress.remove(item.post.id)}
                  onComment={(input) => progress.comment(item.post.id, input)}
                />
              ) : (
                <OrderNoteCard
                  key={`note-${item.note.id}`}
                  note={item.note}
                  clientName={clientName}
                />
              ),
            )}
          </ul>
        )}

        <OrderPrivateNote onAdd={onAddNote} />
      </section>
    </ImagePreviewProvider>
  );
}
