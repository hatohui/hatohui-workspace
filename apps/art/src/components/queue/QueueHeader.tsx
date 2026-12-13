'use client';

import { Search } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, cn } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import type { useMyQueueOrders } from '@/hooks/useMyQueueOrders';
import type { useFindMyOrder } from '@/hooks/useFindMyOrder';
import { QueueAccount } from './QueueAccount';

export function QueueHeader({
  count,
  mine,
  find,
}: {
  count: number;
  mine: ReturnType<typeof useMyQueueOrders>;
  find: ReturnType<typeof useFindMyOrder>;
}) {
  const { t } = useTranslation('art');

  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex items-baseline gap-3">
        <h1 className="font-serif text-[36px] leading-none font-semibold sm:text-[44px]">
          {t('queue.title')}
        </h1>
        {count > 0 && (
          <span className="nums text-[15px] text-text-2">
            {t('queue.inLine', { count })}
          </span>
        )}
      </div>
      {!mine.isAuthLoading &&
        (mine.user ? (
          // The account line sits under My orders on phones.
          <QueueAccount
            email={mine.email}
            isSwitching={find.isSwitching}
            onSwitchEmail={() => void find.switchEmail()}
            className={cn('hidden lg:flex', mine.isEmpty && 'lg:hidden')}
          />
        ) : (
          <Button
            type="button"
            variant="outline"
            className={cn(
              OUTLINE_BUTTON_CLASS,
              'shrink-0 px-4 has-[>svg]:px-4',
            )}
            onClick={find.open}
          >
            <Search aria-hidden className="max-sm:hidden" />
            {t('queue.find.title')}
          </Button>
        ))}
    </header>
  );
}
