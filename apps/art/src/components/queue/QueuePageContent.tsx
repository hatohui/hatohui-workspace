'use client';

import { useCommissionQueue } from '@/hooks/useCommissionQueue';
import { useMyQueueOrders } from '@/hooks/useMyQueueOrders';
import { useFindMyOrder } from '@/hooks/useFindMyOrder';
import { useQueueUnlock } from '@/hooks/useQueueUnlock';
import { QueueHeader } from './QueueHeader';
import { QueueBoard } from './QueueBoard';
import { MyOrders } from './MyOrders';
import { FindMyOrderDialog } from './FindMyOrderDialog';
import { QueueUnlockDialog } from './QueueUnlockDialog';

export function QueuePageContent({ artistId }: { artistId: string }) {
  const queue = useCommissionQueue(artistId);
  const mine = useMyQueueOrders(artistId);
  const find = useFindMyOrder();
  const unlock = useQueueUnlock();

  return (
    <div className="space-y-8">
      <QueueHeader count={queue.items.length} mine={mine} find={find} />
      {mine.user && <MyOrders mine={mine} find={find} />}
      <QueueBoard
        queue={queue}
        accessCodeById={mine.accessCodeById}
        onSelect={unlock.openQueueItem}
      />
      <FindMyOrderDialog find={find} />
      <QueueUnlockDialog unlock={unlock} />
    </div>
  );
}
