'use client';

import { useState } from 'react';
import { arrayMove } from '@dnd-kit/sortable';
import {
  Clock,
  Info,
  Loader2,
  Lock,
  Sparkles,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { PaymentAmountMode } from '@hatohui/models';
import { Button, ErrorState, Skeleton, cn, useToast } from '@hatohui/ui';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { QUIET_BUTTON_CLASS } from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import type { FormScope } from '@/hooks/useOrderFormScopes';
import type { useStagePlan } from '@/hooks/useStagePlan';
import { useStageSuggestions } from '@/hooks/useStageSuggestions';
import {
  DELIVERY_KEY,
  STAGE_PLAN_LIMITS,
  newPaymentId,
  newStageKey,
  paymentsAt,
  type EditorPayment,
  type EditorStage,
  type StagePlanDoc,
} from '@/lib/stage-plan';
import { StageList, type IdeaActions, type StageActions } from './StageList';
import { StagePaymentsPanel, type PaymentActions } from './StagePaymentsPanel';
import { StageTimingsPanel } from './StageTimingsPanel';

type StagePlan = ReturnType<typeof useStagePlan>;

const mapStage = (
  doc: StagePlanDoc,
  key: string,
  patch: Partial<EditorStage>,
): StagePlanDoc => ({
  ...doc,
  stages: doc.stages.map((stage) =>
    stage.key === key ? { ...stage, ...patch } : stage,
  ),
});

/** Where a new payment step goes: the first stage without one, else delivery. */
const nextPayment = (doc: StagePlanDoc): EditorPayment => {
  const free = doc.stages.find(
    (stage) => stage.active && paymentsAt(doc, stage.key).length === 0,
  );
  const paid = doc.payments
    .filter((step) => step.mode === PaymentAmountMode.PERCENT)
    .reduce((sum, step) => sum + step.amount, 0);
  const rest = STAGE_PLAN_LIMITS.percent - paid;
  return {
    id: newPaymentId(),
    stageKey:
      paymentsAt(doc, DELIVERY_KEY).length === 0 || !free
        ? DELIVERY_KEY
        : free.key,
    mode: PaymentAmountMode.PERCENT,
    amount: rest > 0 ? rest : 10,
  };
};

function SaveLine({ plan }: { plan: StagePlan }) {
  const { t } = useTranslation('art');
  if (plan.status === 'saving')
    return (
      <span className="flex items-center gap-2 text-[13px] text-text-2">
        <Loader2 aria-hidden className="size-4 animate-spin" />
        {t('app.orderForms.stages.saving')}
      </span>
    );
  if (plan.status === 'error')
    return (
      <span
        role="alert"
        className="flex items-center gap-2 text-[13px] text-destructive"
      >
        <TriangleAlert aria-hidden className="size-4" />
        {t('app.orderForms.stages.saveFailed')}
        <Button
          type="button"
          variant="ghost"
          onClick={plan.retrySave}
          className={cn(QUIET_BUTTON_CLASS, 'h-9')}
        >
          {t('app.orderForms.retry')}
        </Button>
      </span>
    );
  return null;
}

type Suggestions = ReturnType<typeof useStageSuggestions>;

/** What the AI ideas are doing, when that's worth a line. */
function SuggestionLine({ ai }: { ai: Suggestions }) {
  const { t } = useTranslation('art');
  const line = 'flex min-h-11 items-center gap-2 text-[13px] text-text-2';
  if (ai.status === 'running')
    return (
      <p role="status" className={line}>
        <Loader2 aria-hidden className="size-4 animate-spin text-primary" />
        {ai.finishedOrders > 0
          ? t('app.orderForms.stages.ai.lookingOrders', {
              count: ai.finishedOrders,
            })
          : t('app.orderForms.stages.ai.lookingStages')}
      </p>
    );
  if (ai.status === 'failed')
    return (
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-x-4 rounded-xl bg-sunken px-4 py-1"
      >
        <p className={cn(line, 'text-foreground')}>
          <Info aria-hidden className="size-4 shrink-0 text-text-2" />
          {t('app.orderForms.stages.ai.failed')}
        </p>
        <Button
          type="button"
          variant="ghost"
          onClick={ai.run}
          className={QUIET_BUTTON_CLASS}
        >
          {t('app.orderForms.retry')}
        </Button>
      </div>
    );
  if (ai.status === 'limit')
    return (
      <p
        role="status"
        className={cn(line, 'rounded-xl bg-sunken px-4 text-foreground')}
      >
        <Clock aria-hidden className="size-4 shrink-0 text-text-2" />
        {t('app.orderForms.stages.ai.limit')}
      </p>
    );
  if (ai.status === 'none')
    return (
      <p role="status" className={line}>
        {t('app.orderForms.stages.ai.none')}
      </p>
    );
  return null;
}

/** The stages every order of a type goes through, and what's paid at each. */
export function StagePlanEditor({
  plan,
  scope,
  typeName,
  types,
  money,
}: {
  plan: StagePlan;
  scope: FormScope;
  typeName: string;
  types: { id: string; label: string }[];
  money: OrderFormMoney;
}) {
  const { t, i18n } = useTranslation('art');
  const toast = useToast();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [paymentOpen, setPaymentOpen] = useState<string | null>(null);
  const [confirmShared, setConfirmShared] = useState(false);
  const [showTimings, setShowTimings] = useState(false);
  const { doc, check, change } = plan;
  // Ideas belong to the list being edited: the type's own, or the shared one.
  const ai = useStageSuggestions(
    scope !== null && plan.ownList ? scope : null,
    !!doc,
  );

  if (plan.isError)
    return (
      <ErrorState
        message={t('app.orderForms.stages.loadError')}
        retry={{ label: t('app.orderForms.retry'), onClick: plan.retry }}
      />
    );

  if (plan.isLoading || !doc || !check)
    return (
      <div
        aria-busy
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="space-y-2">
          <Skeleton className="h-5 w-64 rounded-md" />
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-16 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-56 rounded-xl" />
      </div>
    );

  const nameOf = (stage: EditorStage) =>
    stage.label.trim() || t('app.orderForms.stages.untitled');

  const stages: StageActions = {
    openKey,
    focusKey,
    open: (key) => {
      setOpenKey(key);
      setFocusKey(null);
    },
    change: (stage, patch, target) =>
      change(
        t('app.orderForms.stages.history.edit', { label: nameOf(stage) }),
        (current) => mapStage(current, stage.key, patch),
        ['label', 'description', 'days'].includes(target)
          ? `${stage.key}:${target}`
          : undefined,
      ),
    remove: (stage) => {
      change(
        t('app.orderForms.stages.history.remove', { label: nameOf(stage) }),
        (current) => ({
          stages: current.stages.filter((item) => item.key !== stage.key),
          payments: current.payments.filter(
            (step) => step.stageKey !== stage.key,
          ),
        }),
      );
      setOpenKey(null);
      toast.success(
        t('app.orderForms.stages.removed', { label: nameOf(stage) }),
        { label: t('app.orderForms.undo'), onClick: plan.undo },
      );
    },
    move: (fromKey, toKey) => {
      const moved = doc.stages.find((stage) => stage.key === fromKey);
      if (!moved) return;
      change(
        t('app.orderForms.stages.history.move', { label: nameOf(moved) }),
        (current) => {
          const from = current.stages.findIndex((s) => s.key === fromKey);
          const to = current.stages.findIndex((s) => s.key === toKey);
          return { ...current, stages: arrayMove(current.stages, from, to) };
        },
      );
    },
    add: () => {
      const stage: EditorStage = {
        key: newStageKey(),
        label: t('app.orderForms.stages.newStage'),
        description: '',
        days: null,
        active: true,
      };
      change(t('app.orderForms.stages.history.add'), (current) => ({
        ...current,
        stages: [...current.stages, stage],
      }));
      setOpenKey(stage.key);
      setFocusKey(stage.key);
    },
  };

  const ideas: IdeaActions = {
    ideas: ai.ideas,
    isLoading: ai.status === 'running',
    add: (idea) => {
      const taken = doc.stages.some((stage) => stage.key === idea.key);
      const stage: EditorStage = {
        key: taken ? newStageKey() : idea.key,
        label: idea.label,
        description: idea.description ?? '',
        days: idea.days ?? null,
        active: true,
      };
      change(
        t('app.orderForms.stages.history.addIdea', { label: idea.label }),
        (current) => {
          const after = current.stages.findIndex(
            (item) => item.key === idea.afterKey,
          );
          const at =
            idea.afterKey === null
              ? 0
              : after < 0
                ? current.stages.length
                : after + 1;
          return {
            ...current,
            stages: [
              ...current.stages.slice(0, at),
              stage,
              ...current.stages.slice(at),
            ],
          };
        },
      );
      ai.markAdded(idea);
    },
    dismiss: ai.dismiss,
  };

  const payments: PaymentActions = {
    openId: paymentOpen,
    setOpenId: setPaymentOpen,
    change: (step, patch, target) =>
      change(
        t('app.orderForms.stages.history.payment'),
        (current) => ({
          ...current,
          payments: current.payments.map((item) =>
            item.id === step.id ? { ...item, ...patch } : item,
          ),
        }),
        target === 'amount' ? `${step.id}:amount` : undefined,
      ),
    remove: (step) => {
      setPaymentOpen(null);
      change(t('app.orderForms.stages.history.removePayment'), (current) => ({
        ...current,
        payments: current.payments.filter((item) => item.id !== step.id),
      }));
    },
    add: () => {
      const step = nextPayment(doc);
      change(t('app.orderForms.stages.history.addPayment'), (current) => ({
        ...current,
        payments: [...current.payments, step],
      }));
      setPaymentOpen(`panel:${step.id}`);
    },
  };

  const sharedNames = plan.sharedTypeIds
    .map((id) => types.find((type) => type.id === id)?.label)
    .filter((label): label is string => !!label);
  const onShared = scope === null || !plan.ownList;

  const makeCopy = async () => {
    if (!(await plan.makeOwnCopy()))
      toast.error(t('app.orderForms.stages.copyFailed'));
  };
  const backToShared = async () => {
    if (!(await plan.switchToShared()))
      toast.error(t('app.orderForms.stages.sharedFailed'));
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-3">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="flex items-center gap-2 text-[13px] text-text-2">
            <Lock aria-hidden className="size-4" />
            {t('app.orderForms.stages.startsAtQuote')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <SaveLine plan={plan} />
            {!showTimings && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowTimings(true)}
                className={QUIET_BUTTON_CLASS}
              >
                <Clock aria-hidden />
                {t('app.orderForms.stages.timings.open')}
              </Button>
            )}
            {ai.isReady && (ai.status === 'idle' || ai.status === 'none') && (
              <Button
                type="button"
                variant="ghost"
                onClick={ai.run}
                className={QUIET_BUTTON_CLASS}
              >
                <Sparkles aria-hidden />
                {t('app.orderForms.stages.ai.suggest')}
              </Button>
            )}
          </div>
        </div>

        <SuggestionLine ai={ai} />

        {showTimings && (
          <StageTimingsPanel
            scope={scope}
            stages={doc.stages}
            onClose={() => setShowTimings(false)}
          />
        )}

        {onShared && (scope !== null || sharedNames.length > 1) && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-sunken px-4 py-1">
            <p className="flex min-h-11 items-center gap-2 text-[13px]">
              <Users aria-hidden className="size-4 shrink-0 text-text-2" />
              {sharedNames.length > 1
                ? t('app.orderForms.stages.shared', {
                    names: new Intl.ListFormat(i18n.language, {
                      type: 'conjunction',
                    }).format(sharedNames),
                  })
                : t('app.orderForms.stages.sharedList')}
            </p>
            {scope !== null && (
              <Button
                type="button"
                variant="ghost"
                disabled={plan.isCopying}
                onClick={() => void makeCopy()}
                className={QUIET_BUTTON_CLASS}
              >
                {plan.isCopying && (
                  <Loader2 aria-hidden className="animate-spin" />
                )}
                {t('app.orderForms.stages.makeCopy')}
              </Button>
            )}
          </div>
        )}

        <StageList
          doc={doc}
          money={money}
          stages={stages}
          payments={payments}
          ideas={ideas}
        />

        {scope !== null && plan.ownList && (
          <Button
            type="button"
            variant="ghost"
            disabled={plan.isSwitching}
            onClick={() => setConfirmShared(true)}
            className={cn(QUIET_BUTTON_CLASS, '-ml-3')}
          >
            {plan.isSwitching && (
              <Loader2 aria-hidden className="animate-spin" />
            )}
            {t('app.orderForms.stages.useShared')}
          </Button>
        )}
      </div>

      <aside className="lg:sticky lg:top-6">
        <StagePaymentsPanel
          doc={doc}
          check={check}
          money={money}
          actions={payments}
        />
      </aside>

      <ConfirmDialog
        open={confirmShared}
        onOpenChange={setConfirmShared}
        title={t('app.orderForms.stages.sharedDialog.title')}
        description={t('app.orderForms.stages.sharedDialog.body', {
          type: typeName,
        })}
        cancelLabel={t('app.orderForms.stages.sharedDialog.keep')}
        confirmLabel={t('app.orderForms.stages.sharedDialog.confirm')}
        onConfirm={() => void backToShared()}
      />
    </div>
  );
}
