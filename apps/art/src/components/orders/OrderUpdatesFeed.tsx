'use client';

import { ImageIcon } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionPublicDetailDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import type { useCommissionCodeLookup } from '@/hooks/useCommissionLookup';
import { useOrderUpdates } from '@/hooks/useOrderUpdates';
import { OrderUpdatePost } from './OrderUpdatePost';

export function OrderUpdatesFeed({
  code,
  commission,
  lookup,
  isNewestFirst,
}: {
  code: string;
  commission: CommissionPublicDetailDto;
  lookup: ReturnType<typeof useCommissionCodeLookup>;
  isNewestFirst: boolean;
}) {
  const { t } = useTranslation('art');
  const updates = useOrderUpdates(code, commission, lookup, isNewestFirst);
  const empty = !updates.isLoading && !updates.hasProgress && (
    <li
      className={cn(
        CARD_CLASS,
        'flex flex-col items-center gap-3 px-6 py-8 text-center',
      )}
    >
      <ImageIcon aria-hidden className="size-6 text-text-2" />
      <p className="text-[15px] text-text-2">{t('orders.noUpdates')}</p>
    </li>
  );

  return (
    <ol className="space-y-4">
      {isNewestFirst && empty}
      {updates.posts.map((post) => (
        <OrderUpdatePost
          key={post.id}
          post={post}
          upload={updates.upload}
          onComment={(input) => updates.comment(post, input)}
        />
      ))}
      {!isNewestFirst && empty}
    </ol>
  );
}
