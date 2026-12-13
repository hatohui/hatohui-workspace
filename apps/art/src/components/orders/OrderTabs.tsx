'use client';

import { useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionPublicDetailDto } from '@hatohui/models';
import { Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import type { useCommissionCodeLookup } from '@/hooks/useCommissionLookup';
import { OrderUpdatesFeed } from './OrderUpdatesFeed';
import { OrderSettings } from './OrderSettings';

const TAB_CLASS =
  'min-h-10 flex-1 rounded-lg px-5 text-[15px] text-text-2 data-[state=active]:bg-surface data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-card sm:flex-none dark:data-[state=active]:bg-card-hover';

export function OrderTabs({
  code,
  commission,
  lookup,
}: {
  code: string;
  commission: CommissionPublicDetailDto;
  lookup: ReturnType<typeof useCommissionCodeLookup>;
}) {
  const { t } = useTranslation('art');
  const [tab, setTab] = useState('updates');
  const [isNewestFirst, setIsNewestFirst] = useState(true);
  const sortLabel = isNewestFirst
    ? t('orders.newestFirst')
    : t('orders.oldestFirst');

  return (
    <Tabs value={tab} onValueChange={setTab} className="gap-4">
      <div className="flex items-center gap-3">
        <TabsList className="h-auto flex-1 gap-1 rounded-xl bg-sunken p-1 sm:flex-none">
          <TabsTrigger value="updates" className={TAB_CLASS}>
            {t('orders.tabs.updates')}
          </TabsTrigger>
          <TabsTrigger value="settings" className={TAB_CLASS}>
            {t('orders.tabs.settings')}
          </TabsTrigger>
        </TabsList>
        {tab === 'updates' && (
          <Button
            variant="outline"
            onClick={() => setIsNewestFirst((value) => !value)}
            aria-label={t('orders.page.sort', { order: sortLabel })}
            className={`${OUTLINE_BUTTON_CLASS} ml-auto size-12 px-0 sm:size-auto sm:px-4 has-[>svg]:px-0 sm:has-[>svg]:px-4`}
          >
            <ArrowDownUp aria-hidden />
            <span className="max-sm:sr-only">{sortLabel}</span>
          </Button>
        )}
      </div>
      <TabsContent value="updates">
        <OrderUpdatesFeed
          code={code}
          commission={commission}
          lookup={lookup}
          isNewestFirst={isNewestFirst}
        />
      </TabsContent>
      <TabsContent value="settings">
        <OrderSettings code={code} commission={commission} />
      </TabsContent>
    </Tabs>
  );
}
