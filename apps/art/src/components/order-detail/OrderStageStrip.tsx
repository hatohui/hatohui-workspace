'use client';

import { useTranslation } from '@hatohui/i18n';
import type { OrderPaymentDto, OrderPlanDto } from '@hatohui/models';
import { cn } from '@hatohui/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { paymentsByStage } from '@/lib/order-detail';
import type { OrderPlanAdmin } from '@/hooks/useOrderPlanAdmin';
import { OrderStageMenu } from './OrderStageMenu';

const COLUMN_CLASS = 'min-w-[7.5rem] flex-1 basis-0 pt-0 pb-4';

export function OrderStageStrip({
  plan,
  admin,
  editable,
  canMove,
}: {
  plan: OrderPlanDto;
  admin: OrderPlanAdmin;
  editable: boolean;
  canMove: boolean;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const byStage = paymentsByStage(plan.payments);

  const payLine = (payments: OrderPaymentDto[] | undefined) =>
    (payments ?? [])
      .map((payment) => {
        const amount =
          payment.mode === 'PERCENT'
            ? `${payment.value}%`
            : format.money(payment.amount, plan.currency);
        return t(
          payment.paidAt
            ? 'commission.artistOrder.strip.paid'
            : 'commission.artistOrder.strip.due',
          { amount },
        );
      })
      .join(' · ');

  const deliveryDone = plan.allDone;

  return (
    <ol
      aria-label={t('commission.artistOrder.strip.label')}
      className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0"
    >
      {plan.stages.map((stage) => {
        const isOn = stage.state === 'DONE' || stage.state === 'CURRENT';
        const isCurrent = stage.state === 'CURRENT';
        const isSkipped = stage.state === 'SKIPPED';
        const sub = isCurrent
          ? t('commission.artistOrder.strip.now')
          : isSkipped
            ? t('commission.artistOrder.strip.skipped')
            : payLine(byStage.get(stage.id));
        return (
          <li
            key={stage.id}
            aria-current={isCurrent ? 'step' : undefined}
            className={COLUMN_CLASS}
          >
            <span
              aria-hidden
              className={cn(
                'block h-1 rounded-full',
                isOn ? 'bg-primary' : 'bg-meter-off',
                isSkipped && 'opacity-50',
              )}
            />
            <OrderStageMenu
              stage={stage}
              admin={admin}
              editable={editable}
              canMove={canMove}
            >
              <span
                className={cn(
                  'block truncate text-[15px]',
                  isCurrent ? 'font-semibold' : 'text-text-2',
                  isSkipped && 'line-through',
                )}
              >
                {stage.label}
              </span>
              <span
                className={cn(
                  'nums block min-h-5 truncate text-[13px]',
                  isCurrent
                    ? 'font-semibold text-accent-foreground'
                    : 'text-text-2',
                )}
              >
                {sub}
                <span className="sr-only">
                  {stage.state === 'DONE' &&
                    ` · ${t('commission.artistOrder.strip.done')}`}
                </span>
              </span>
            </OrderStageMenu>
          </li>
        );
      })}
      <li className={COLUMN_CLASS}>
        <span
          aria-hidden
          className={cn(
            'block h-1 rounded-full',
            deliveryDone ? 'bg-primary' : 'bg-meter-off',
          )}
        />
        <div className="mt-2 px-0">
          <span className="block truncate text-[15px] text-text-2">
            {t('commission.artistOrder.strip.delivery')}
          </span>
          <span className="nums block min-h-5 truncate text-[13px] text-text-2">
            {payLine(byStage.get(null))}
          </span>
        </div>
      </li>
    </ol>
  );
}
