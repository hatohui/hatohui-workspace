'use client';

import { useState, type ReactNode } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionDetailDto, OrderPlanDto } from '@hatohui/models';
import { Button, useToast } from '@hatohui/ui';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import type { OrderPlanAdmin } from '@/hooks/useOrderPlanAdmin';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import {
  ORDER_STARTABLE_STATUSES,
  currentStageOf,
  nextOpenStage,
  stageTiming,
} from '@/lib/order-detail';

const LIGHT_BUTTON_CLASS =
  'h-11 rounded-lg border border-night-muted/70 bg-transparent px-5 text-[15px] font-semibold text-night-foreground shadow-none hover:bg-night-foreground/10 hover:text-night-foreground has-[>svg]:px-5';

type Status = CommissionDetailDto['status'];

/** The one thing to do next on this order, in a dark band. */
export function OrderNowCard({
  commission,
  plan,
  admin,
  setStatus,
  onPostUpdate,
}: {
  commission: CommissionDetailDto;
  plan: OrderPlanDto | undefined;
  admin: OrderPlanAdmin;
  setStatus: (status: Status) => Promise<unknown>;
  onPostUpdate: (final: boolean) => void;
}) {
  const { t } = useTranslation('art');
  const toast = useToast();
  const format = useCommissionFormatters();
  const [now] = useState(() => Date.now());
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } catch {
      toast.error(t('commission.artistOrder.saveFailed'));
    } finally {
      setBusy(false);
    }
  };
  const disabled = busy || admin.isBusy;
  const name = commission.clientName;
  const current = currentStageOf(plan);
  const status = commission.status;

  let eyebrow: string;
  let headline: string;
  let actions: ReactNode = null;
  const next = plan && !plan.allDone ? nextOpenStage(plan) : null;

  if (status === 'PENDING') {
    eyebrow = t('commission.artistOrder.now.newRequest');
    headline = t('commission.artistOrder.now.waiting', { name });
    actions = (
      <>
        <Button
          disabled={disabled}
          onClick={() => void run(() => setStatus('ACCEPTED'))}
          className={PRIMARY_BUTTON_CLASS}
        >
          {t('commission.artistOrder.now.accept')}
        </Button>
        <Button
          variant="outline"
          disabled={disabled}
          onClick={() => setConfirmDecline(true)}
          className={LIGHT_BUTTON_CLASS}
        >
          {t('commission.artistOrder.now.decline')}
        </Button>
      </>
    );
  } else if (status === 'DECLINED' || status === 'CANCELLED') {
    eyebrow = t(`commission.status.${status}`);
    headline = t(
      status === 'DECLINED'
        ? 'commission.artistOrder.now.declined'
        : 'commission.artistOrder.now.cancelled',
    );
  } else if (status === 'COMPLETED') {
    eyebrow = t('commission.status.COMPLETED');
    headline = commission.deliveredAt
      ? t('commission.artistOrder.now.completedOn', {
          date: format.date(commission.deliveredAt),
        })
      : t('commission.artistOrder.now.completed');
  } else if (commission.deliveredAt) {
    eyebrow = t('commission.artistOrder.now.delivered');
    headline = t('commission.artistOrder.now.deliveredOn', {
      date: format.date(commission.deliveredAt),
    });
    actions = (
      <Button
        disabled={disabled}
        onClick={() => void run(() => setStatus('COMPLETED'))}
        className={PRIMARY_BUTTON_CLASS}
      >
        {t('commission.artistOrder.now.complete')}
      </Button>
    );
  } else if (ORDER_STARTABLE_STATUSES.includes(status)) {
    eyebrow = t('commission.artistOrder.now.next');
    headline = t('commission.artistOrder.now.accepted');
    const first = plan?.stages.find((stage) => stage.state !== 'SKIPPED');
    actions = (
      <Button
        disabled={disabled}
        onClick={() => void run(admin.start)}
        className={PRIMARY_BUTTON_CLASS}
      >
        {first
          ? t('commission.artistOrder.now.startStage', { label: first.label })
          : t('commission.artistOrder.now.start')}
      </Button>
    );
  } else if (current) {
    const timing = stageTiming(current, now);
    eyebrow = t('commission.artistOrder.now.current', {
      label: current.label,
    });
    const started =
      timing.elapsed === 0
        ? t('commission.artistOrder.now.startedToday')
        : t('commission.artistOrder.now.startedAgo', { count: timing.elapsed });
    const left =
      timing.left == null
        ? ''
        : timing.left > 0
          ? t('commission.artistOrder.now.daysLeft', { count: timing.left })
          : timing.left === 0
            ? t('commission.artistOrder.now.lastDay')
            : t('commission.artistOrder.now.overPlan', {
                count: -timing.left,
              });
    headline = [started, left].filter(Boolean).join(' ');
    actions = (
      <>
        <Button
          disabled={disabled}
          onClick={() => void run(admin.finishCurrent)}
          className={PRIMARY_BUTTON_CLASS}
        >
          {t('commission.artistOrder.now.finish', { label: current.label })}
        </Button>
        <Button
          variant="outline"
          onClick={() => onPostUpdate(false)}
          className={LIGHT_BUTTON_CLASS}
        >
          {t('commission.artistOrder.now.postUpdate')}
        </Button>
      </>
    );
  } else if (next) {
    eyebrow = t('commission.artistOrder.now.next');
    headline = t('commission.artistOrder.now.between');
    actions = (
      <Button
        disabled={disabled}
        onClick={() => void run(() => admin.moveTo(next.id))}
        className={PRIMARY_BUTTON_CLASS}
      >
        {t('commission.artistOrder.now.startStage', { label: next.label })}
      </Button>
    );
  } else {
    eyebrow = t('commission.artistOrder.now.next');
    headline = t('commission.artistOrder.now.allDone');
    actions = (
      <Button
        onClick={() => onPostUpdate(true)}
        className={PRIMARY_BUTTON_CLASS}
      >
        {t('commission.artistOrder.now.postFinal')}
      </Button>
    );
  }

  return (
    <section
      aria-labelledby="order-now-title"
      className="rounded-xl bg-night px-5 py-6 text-night-foreground sm:px-8 sm:py-7"
    >
      <p className="text-[13px] font-semibold text-night-muted">{eyebrow}</p>
      <h2
        id="order-now-title"
        className="nums mt-2 text-xl leading-snug font-semibold sm:text-[22px]"
      >
        {headline}
      </h2>
      {actions && <div className="mt-4 flex flex-wrap gap-3">{actions}</div>}
      <ConfirmDialog
        open={confirmDecline}
        onOpenChange={setConfirmDecline}
        title={t('commission.artistOrder.now.declineTitle', { name })}
        description={t('commission.artistOrder.now.declineBody')}
        confirmLabel={t('commission.artistOrder.now.decline')}
        cancelLabel={t('commission.artistOrder.keep')}
        onConfirm={() => void run(() => setStatus('DECLINED'))}
      />
    </section>
  );
}
