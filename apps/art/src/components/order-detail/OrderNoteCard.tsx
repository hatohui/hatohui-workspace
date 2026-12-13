'use client';

import { Lock, MessageSquare } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommentDto } from '@hatohui/models';
import { SeenStatus } from '@/components/shared/SeenStatus';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { commentSeenState } from '@/lib/seenState';

/** A note on the order: private ones on a sunken card, others as sent. */
export function OrderNoteCard({
  note,
  clientName,
}: {
  note: CommentDto;
  clientName: string;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const isPrivate = note.visibility === 'INTERNAL';
  const fromClient = note.authorRole === 'CLIENT';

  return (
    <li className="space-y-1 rounded-xl bg-sunken px-5 py-4 sm:px-6">
      <div className="flex items-center gap-2">
        <p className="flex flex-1 items-center gap-1.5 text-[13px] font-semibold text-text-2">
          {isPrivate ? (
            <Lock aria-hidden className="size-3.5" />
          ) : (
            <MessageSquare aria-hidden className="size-3.5" />
          )}
          {isPrivate
            ? t('commission.artistOrder.onlyYouSee')
            : fromClient
              ? t('commission.artistOrder.note.from', { name: clientName })
              : t('commission.artistOrder.note.to', { name: clientName })}
        </p>
        {!isPrivate && (
          <SeenStatus state={commentSeenState(note, 'ARTIST', true)} />
        )}
        <span className="nums text-[13px] text-text-2">
          {format.date(note.createdAt)}
        </span>
      </div>
      <p className="text-[15px] break-words whitespace-pre-line">{note.body}</p>
    </li>
  );
}
