'use client';

import { useId } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useMyStageTimings } from '@hatohui/models';
import { Button, ErrorState, Skeleton, cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import type { FormScope } from '@/hooks/useOrderFormScopes';
import type { EditorStage } from '@/lib/stage-plan';

/** Real days this far over what was set get called out. */
const SLOW_BY = 1;

/** How long each stage really took on recent finished orders. Read only. */
export function StageTimingsPanel({
  scope,
  stages,
  onClose,
}: {
  scope: FormScope;
  stages: EditorStage[];
  onClose: () => void;
}) {
  const { t } = useTranslation('art');
  const headingId = useId();
  const query = useMyStageTimings(scope ? { commissionTypeId: scope } : {});
  const data = query.data?.data;

  const title = (
    <div className="flex items-start justify-between gap-3">
      <h3 id={headingId} className="font-serif text-xl">
        {t('app.orderForms.stages.timings.title')}
      </h3>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onClose}
        aria-label={t('app.orderForms.stages.timings.close')}
        className="-mt-1 -mr-2 size-11"
      >
        <X aria-hidden />
      </Button>
    </div>
  );

  const body = () => {
    if (query.isError) {
      return (
        <ErrorState
          message={t('app.orderForms.stages.timings.failed')}
          retry={{
            label: t('app.orderForms.retry'),
            onClick: () => void query.refetch(),
          }}
        />
      );
    }
    if (!data) {
      return (
        <div aria-busy className="space-y-3 pt-1">
          <Skeleton className="h-4 w-48" />
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-6 w-full" />
          ))}
        </div>
      );
    }
    if (data.finishedOrders < data.minimumOrders) {
      return (
        <div className="space-y-2">
          <div aria-hidden className="flex gap-1">
            {Array.from({ length: data.minimumOrders }, (_, at) => (
              <span
                key={at}
                className={cn(
                  'h-1 flex-1 rounded-full',
                  at < data.finishedOrders ? 'bg-primary' : 'bg-meter-off',
                )}
              />
            ))}
          </div>
          <p className="nums text-[14px] text-text-2">
            {t('app.orderForms.stages.timings.unlock', {
              count: data.minimumOrders,
              have: data.finishedOrders,
            })}
          </p>
        </div>
      );
    }

    const byKey = new Map(data.stages.map((stage) => [stage.key, stage]));
    const rows = stages
      .filter((stage) => stage.active)
      .map((stage) => ({
        key: stage.key,
        label: stage.label.trim() || t('app.orderForms.stages.untitled'),
        set: stage.days,
        actual: byKey.get(stage.key)?.actualDays ?? null,
      }));
    const slowest = rows
      .filter((row) => row.set !== null && row.actual !== null)
      .map((row) => ({ ...row, over: (row.actual ?? 0) - (row.set ?? 0) }))
      .filter((row) => row.over >= SLOW_BY)
      .sort((a, b) => b.over - a.over)[0];

    return (
      <div className="space-y-3">
        <p className="nums text-[14px] text-text-2">
          {t('app.orderForms.stages.timings.from', { count: data.lookedAt })}
        </p>
        <ul className="divide-y divide-edge">
          {rows.map((row) => {
            const slow =
              row.set !== null &&
              row.actual !== null &&
              row.actual - row.set >= SLOW_BY;
            return (
              <li
                key={row.key}
                className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-0.5 py-2 text-[15px]"
              >
                <span className="min-w-0 flex-1 truncate">{row.label}</span>
                <span className="nums text-[13px] text-text-2">
                  {row.set === null
                    ? t('app.orderForms.stages.timings.noneSet')
                    : t('app.orderForms.stages.timings.set', {
                        count: row.set,
                      })}
                </span>
                <span
                  className={cn(
                    'nums w-28 text-right text-[14px] font-medium',
                    row.actual === null
                      ? 'font-normal text-text-2'
                      : slow && 'text-tint-coral-foreground',
                  )}
                >
                  {row.actual === null
                    ? t('app.orderForms.stages.timings.notTimed')
                    : t('app.orderForms.stages.timings.really', {
                        count: row.actual,
                      })}
                </span>
              </li>
            );
          })}
        </ul>
        {slowest && (
          <p className="nums text-[14px] text-tint-coral-foreground">
            {t('app.orderForms.stages.timings.slower', {
              label: slowest.label,
              count: slowest.over,
            })}
          </p>
        )}
      </div>
    );
  };

  return (
    <section
      aria-labelledby={headingId}
      className={cn(CARD_CLASS, 'space-y-3 p-5')}
    >
      {title}
      {body()}
    </section>
  );
}
