'use client';

import Image from 'next/image';
import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { OrderStepActions } from '../OrderStepActions';
import { OrderBarEstimate } from './OrderBarEstimate';
import { OrderBarProgress } from './OrderBarProgress';

export function OrderDesktopBar({
  order,
}: {
  order: ReturnType<typeof useCommissionOrder>;
}) {
  const { summary, steps, form, examples } = order;
  const cover = examples.items[0];

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-edge bg-surface shadow-raised">
      <div className="mx-auto flex max-w-[1216px] items-center gap-6 px-6 py-4">
        {summary.title && (
          <div className="flex min-w-0 shrink items-center gap-3 border-r border-edge pr-6">
            {cover && (
              <span className="artwork-frame relative size-14 shrink-0 overflow-hidden rounded-lg bg-sunken">
                <Image
                  src={cover.thumbnailUrl ?? cover.publicUrl}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-semibold">
                {summary.title}
              </span>
              {summary.subtitle && (
                <span className="block truncate text-[13px] text-text-2">
                  {summary.subtitle}
                </span>
              )}
            </span>
          </div>
        )}
        <OrderBarEstimate summary={summary} />
        <div className="flex min-w-0 flex-1 justify-center">
          <OrderBarProgress steps={steps} />
        </div>
        <OrderStepActions
          steps={steps}
          isSending={form.isSubmitting}
          className="w-[332px] shrink-0"
        />
      </div>
    </div>
  );
}
