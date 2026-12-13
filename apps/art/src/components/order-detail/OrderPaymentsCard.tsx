'use client';

import { useState, type FormEvent } from 'react';
import { CircleCheck, Circle } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { OrderPaymentDto, OrderPlanDto } from '@hatohui/models';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  cn,
  useToast,
} from '@hatohui/ui';
import {
  CARD_CLASS,
  FIELD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import type { OrderPlanAdmin } from '@/hooks/useOrderPlanAdmin';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';

const NOTE_MAX = 200;

export function OrderPaymentsCard({
  plan,
  admin,
  fallbackTotal,
  editable,
}: {
  plan: OrderPlanDto;
  admin: OrderPlanAdmin;
  /** Price to show before the steps are copied onto the order. */
  fallbackTotal: string | null;
  editable: boolean;
}) {
  const { t } = useTranslation('art');
  const toast = useToast();
  const format = useCommissionFormatters();
  const [marking, setMarking] = useState<OrderPaymentDto | null>(null);
  const [note, setNote] = useState('');
  const money = (amount: number) => format.money(amount, plan.currency);

  const stepName = (payment: OrderPaymentDto) => {
    const amount =
      payment.mode === 'PERCENT' ? `${payment.value}%` : money(payment.amount);
    const stage =
      payment.stageLabel ?? t('commission.artistOrder.strip.delivery');
    return t('commission.artistOrder.payments.step', { amount, stage });
  };

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      return true;
    } catch {
      toast.error(t('commission.artistOrder.saveFailed'));
      return false;
    }
  };

  const openMark = (payment: OrderPaymentDto) => {
    setNote('');
    setMarking(payment);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!marking) return;
    const ok = await run(() =>
      admin.markPaid(marking.id, note.trim() || undefined),
    );
    if (ok) setMarking(null);
  };

  const firstUnpaid = plan.payments.find((payment) => !payment.paidAt);
  const percent =
    plan.total > 0
      ? Math.min(100, Math.round((plan.paid / plan.total) * 100))
      : 0;

  return (
    <section
      aria-labelledby="order-payments-title"
      className={cn(CARD_CLASS, 'px-5 py-5 sm:px-6')}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="order-payments-title"
          className="text-[13px] font-semibold text-text-2"
        >
          {t('commission.artistOrder.payments.title')}
        </h2>
        {plan.payments.length > 0 && (
          <p className="nums text-[13px] text-text-2">
            {t('commission.artistOrder.payments.paidOf', {
              paid: money(plan.paid),
              total: money(plan.total),
            })}
          </p>
        )}
      </div>

      {!plan.planned ? (
        <div className="mt-3 space-y-1">
          {fallbackTotal && (
            <p className="nums text-xl font-semibold">{fallbackTotal}</p>
          )}
          <p className="text-[15px] text-text-2">
            {t('commission.artistOrder.payments.unplanned')}
          </p>
        </div>
      ) : plan.payments.length === 0 ? (
        <p className="mt-3 text-[15px] text-text-2">
          {t('commission.artistOrder.payments.none')}
        </p>
      ) : (
        <>
          <div
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={t('commission.artistOrder.payments.meter')}
            className="mt-3 h-1 overflow-hidden rounded-full bg-meter-off"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${percent}%` }}
            />
          </div>
          <ul className="mt-2 divide-y divide-edge">
            {plan.payments.map((payment) => {
              const paid = Boolean(payment.paidAt);
              const name = stepName(payment);
              const sub = paid
                ? [
                    t('commission.artistOrder.payments.paidOn', {
                      date: format.date(payment.paidAt),
                    }),
                    payment.note,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : payment.isDue
                  ? t('commission.artistOrder.payments.dueNow')
                  : t('commission.artistOrder.payments.dueAt', {
                      stage:
                        payment.stageLabel ??
                        t('commission.artistOrder.strip.delivery'),
                    });
              return (
                <li key={payment.id} className="flex items-center gap-2 py-2">
                  {editable ? (
                    <button
                      type="button"
                      aria-pressed={paid}
                      aria-label={t(
                        paid
                          ? 'commission.artistOrder.payments.markUnpaid'
                          : 'commission.artistOrder.payments.markPaidStep',
                        { step: name },
                      )}
                      disabled={admin.isBusy}
                      onClick={() =>
                        paid
                          ? void run(() => admin.markUnpaid(payment.id))
                          : openMark(payment)
                      }
                      className="-ml-2.5 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-control hover:bg-sunken focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-default"
                    >
                      {paid ? (
                        <CircleCheck
                          aria-hidden
                          className="size-5 text-primary"
                        />
                      ) : (
                        <Circle aria-hidden className="size-5" />
                      )}
                    </button>
                  ) : paid ? (
                    <CircleCheck
                      aria-hidden
                      className="mr-2 size-5 shrink-0 text-primary"
                    />
                  ) : (
                    <Circle
                      aria-hidden
                      className="mr-2 size-5 shrink-0 text-control"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="nums text-[15px]">{name}</p>
                    <p
                      className={cn(
                        'nums truncate text-[13px]',
                        !paid && payment.isDue
                          ? 'font-semibold text-accent-foreground'
                          : 'text-text-2',
                      )}
                    >
                      {sub}
                    </p>
                  </div>
                  <p className="nums shrink-0 text-[15px] font-semibold">
                    {money(payment.amount)}
                  </p>
                </li>
              );
            })}
          </ul>
          {editable && firstUnpaid && (
            <Button
              variant="outline"
              onClick={() => openMark(firstUnpaid)}
              className={cn(OUTLINE_BUTTON_CLASS, 'mt-2 w-full')}
            >
              {t('commission.artistOrder.payments.markPaid')}
            </Button>
          )}
        </>
      )}

      <Dialog
        open={marking != null}
        onOpenChange={(open) => !open && setMarking(null)}
      >
        <DialogContent>
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {marking &&
                  t('commission.artistOrder.payments.dialogTitle', {
                    step: stepName(marking),
                    amount: money(marking.amount),
                  })}
              </DialogTitle>
              <DialogDescription>
                {t('commission.artistOrder.payments.dialogBody')}
              </DialogDescription>
            </DialogHeader>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-semibold">
                {t('commission.artistOrder.payments.noteLabel')}
              </span>
              <Input
                value={note}
                maxLength={NOTE_MAX}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t(
                  'commission.artistOrder.payments.notePlaceholder',
                )}
                className={FIELD_CLASS}
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setMarking(null)}
                className={OUTLINE_BUTTON_CLASS}
              >
                {t('commission.artistOrder.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={admin.isBusy}
                className={PRIMARY_BUTTON_CLASS}
              >
                {t('commission.artistOrder.payments.confirm')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
