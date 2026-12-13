'use client';

import { useTranslation } from '@hatohui/i18n';
import { Button, Skeleton, cn } from '@hatohui/ui';
import { CARD_CLASS, OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import type { useMyQueueOrders } from '@/hooks/useMyQueueOrders';
import type { useFindMyOrder } from '@/hooks/useFindMyOrder';
import { LoadingRegion } from '@/components/shared/skeletons/LoadingRegion';
import { MyOrderFeature } from './MyOrderFeature';
import { MyOrderRow } from './MyOrderRow';
import { MyOrdersDelivered } from './MyOrdersDelivered';
import { MyOrdersEmpty } from './MyOrdersEmpty';
import { QueueAccount } from './QueueAccount';

export function MyOrders({
  mine,
  find,
}: {
  mine: ReturnType<typeof useMyQueueOrders>;
  find: ReturnType<typeof useFindMyOrder>;
}) {
  const { t } = useTranslation('art');

  if (mine.isLoading)
    return (
      <LoadingRegion className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
        <Skeleton className="h-[280px] rounded-xl" />
        <div className="space-y-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </LoadingRegion>
    );

  if (mine.isError)
    return (
      <div
        role="alert"
        className={cn(CARD_CLASS, 'flex flex-col items-start gap-3 p-6')}
      >
        <p className="text-[15px]">{t('queue.mine.loadFailed')}</p>
        <Button
          type="button"
          variant="outline"
          className={OUTLINE_BUTTON_CLASS}
          onClick={mine.retry}
        >
          {t('common:retry')}
        </Button>
      </div>
    );

  if (mine.isEmpty)
    return (
      <MyOrdersEmpty
        email={mine.email}
        isSwitching={find.isSwitching}
        onSwitchEmail={() => void find.switchEmail()}
      />
    );

  const side = (
    <>
      {mine.otherActive.map((order) => (
        <MyOrderRow key={order.id} order={order} isWaiting={false} />
      ))}
      {mine.waiting.map((order) => (
        <MyOrderRow key={order.id} order={order} isWaiting />
      ))}
      {mine.delivered.length > 0 && (
        <MyOrdersDelivered orders={mine.delivered} />
      )}
    </>
  );

  return (
    <section aria-labelledby="my-orders" className="space-y-3">
      <h2
        id="my-orders"
        className="flex items-baseline gap-2 text-[15px] font-semibold"
      >
        {t('queue.mine.title')}
        {mine.openCount > 0 && (
          <span className="nums font-normal text-text-2">
            {t('queue.mine.active', { count: mine.openCount })}
          </span>
        )}
      </h2>
      {mine.featured ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr] lg:items-start">
          <MyOrderFeature order={mine.featured} />
          <div className="space-y-4">{side}</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          {side}
        </div>
      )}
      <QueueAccount
        email={mine.email}
        isSwitching={find.isSwitching}
        onSwitchEmail={() => void find.switchEmail()}
        className="lg:hidden"
      />
    </section>
  );
}
