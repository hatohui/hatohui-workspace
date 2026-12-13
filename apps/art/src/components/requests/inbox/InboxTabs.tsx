'use client';

import { useTranslation } from '@hatohui/i18n';
import { Tabs, TabsList, TabsTrigger, cn } from '@hatohui/ui';
import { INBOX_TABS, type InboxTab } from '@/lib/requests-inbox';

const TAB_CLASS =
  'group min-h-10 min-w-0 flex-1 gap-1 rounded-lg px-1.5 text-[14px] text-text-2 data-[state=active]:bg-surface data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-card sm:flex-none sm:gap-2 sm:px-5 sm:text-[15px] dark:data-[state=active]:bg-card-hover';

export function InboxTabs({
  tab,
  counts,
  onChange,
}: {
  tab: InboxTab;
  counts: Record<InboxTab, number | null>;
  onChange: (tab: InboxTab) => void;
}) {
  const { t } = useTranslation('art');

  return (
    <Tabs value={tab} onValueChange={(value) => onChange(value as InboxTab)}>
      <TabsList className="h-auto w-full gap-1 rounded-xl bg-sunken p-1 sm:w-auto">
        {INBOX_TABS.map((name) => (
          <TabsTrigger key={name} value={name} className={TAB_CLASS}>
            {t(`app.inbox.tabs.${name}`)}
            {counts[name] != null && (
              <span
                className={cn(
                  'nums min-w-5 rounded-full px-1 py-0.5 text-[12px] font-semibold sm:min-w-6 sm:px-1.5',
                  'bg-surface text-text-2 group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground dark:bg-card-hover',
                )}
              >
                {counts[name]}
              </span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
