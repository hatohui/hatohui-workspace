'use client';

import { useTranslation } from '@hatohui/i18n';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@hatohui/ui';
import { COMMISSION_SETTINGS_TABS } from '@/constants/commission';
import { useTabParam } from '@/hooks/useTabParam';
import { CommissionArtSettingsSection } from './CommissionArtSettingsSection';
import { CommissionPricingTab } from './CommissionPricingTab';

const TAB_CLASS =
  'min-h-10 min-w-0 flex-1 rounded-lg px-5 text-[15px] text-text-2 data-[state=active]:bg-surface data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-card sm:flex-none dark:data-[state=active]:bg-card-hover';

export function CommissionSettings({ artistId }: { artistId: string }) {
  const { t } = useTranslation('art');
  const { tab, setTab } = useTabParam(COMMISSION_SETTINGS_TABS, 'general');

  return (
    <Tabs value={tab} onValueChange={setTab} className="gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-serif text-[28px] leading-tight sm:text-[32px]">
          {t('app.commissionSettings.title')}
        </h1>
        <TabsList className="h-auto w-full gap-1 rounded-xl bg-sunken p-1 sm:w-auto">
          {COMMISSION_SETTINGS_TABS.map((name) => (
            <TabsTrigger key={name} value={name} className={TAB_CLASS}>
              {t(`app.commissionSettings.tabs.${name}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value="general">
        <CommissionArtSettingsSection />
      </TabsContent>
      <TabsContent value="pricing">
        <CommissionPricingTab artistId={artistId} />
      </TabsContent>
    </Tabs>
  );
}
