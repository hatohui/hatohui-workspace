'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionOpeningDto } from '@hatohui/models';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  cn,
} from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import { useOpeningText } from '@/hooks/useOpeningText';

/** Windows that have closed, newest first. A row opens its details. */
export function PastWindows({ items }: { items: CommissionOpeningDto[] }) {
  const { t } = useTranslation('art');
  const text = useOpeningText();
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = items.find((item) => item.id === openId);

  return (
    <section className={cn(CARD_CLASS, 'px-5 py-5 sm:px-6')}>
      <h2 className="text-[18px] font-semibold">{t('app.openings.past')}</h2>
      <ul className="mt-2 divide-y divide-edge">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setOpenId(item.id)}
              className="-mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-card-hover focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">
                  {text.title(item)}
                </span>
                <span className="nums block text-[14px] text-text-2">
                  {`${text.day(item.openedAt ?? item.createdAt)} – ${text.day(item.closedAt)} · ${text.summary(item)}`}
                </span>
              </span>
              <ChevronRight
                aria-hidden
                className="size-4 shrink-0 text-text-2"
              />
            </button>
          </li>
        ))}
      </ul>

      <Sheet open={!!shown} onOpenChange={(next) => !next && setOpenId(null)}>
        <SheetContent closeLabel={t('app.openings.closeDetails')}>
          {shown && (
            <>
              <SheetHeader>
                <SheetTitle>{text.title(shown)}</SheetTitle>
              </SheetHeader>
              <SheetBody>
                <dl className="space-y-4 text-[15px]">
                  {[
                    [
                      t('app.openings.detail.opened'),
                      text.when(shown.openedAt),
                    ],
                    [
                      t('app.openings.detail.closed'),
                      text.when(shown.closedAt),
                    ],
                    [
                      t('app.openings.detail.closes'),
                      t(`app.openings.mode.${shown.endMode}`),
                    ],
                    [
                      t('app.openings.detail.slots'),
                      shown.slotCap
                        ? t('app.openings.slotsOfCap', {
                            taken: shown.slotsTaken,
                            cap: shown.slotCap,
                          })
                        : t('app.openings.slotsCount', {
                            count: shown.slotsTaken,
                          }),
                    ],
                    [t('app.openings.detail.result'), text.ended(shown)],
                  ].map(([label, value]) => (
                    <div key={label} className="space-y-0.5">
                      <dt className="text-[14px] text-text-2">{label}</dt>
                      <dd className="nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </SheetBody>
            </>
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}
