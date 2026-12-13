'use client';

import { ArrowRight, Send, TriangleAlert, X } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import type { OrderFormMoney } from '@/hooks/useOrderFormMoney';
import type {
  BuilderDoc,
  BuilderProblem,
  FormChange,
} from '@/lib/order-form-builder';

interface Line {
  title: string;
  details: string[];
}

function useChangeLines(money: OrderFormMoney) {
  const { t } = useTranslation('art');
  const line = (change: FormChange): { title: string; detail: string } => {
    switch (change.kind) {
      case 'basePrice':
        return {
          title: t('app.orderForms.changes.startingPrice'),
          detail: t('app.orderForms.changes.basePrice', {
            from: money.money(change.from),
            to: money.money(change.to),
          }),
        };
      case 'added':
        return {
          title: change.label,
          detail: t('app.orderForms.changes.added'),
        };
      case 'removed':
        return {
          title: change.label,
          detail: t('app.orderForms.changes.removed'),
        };
      case 'renamed':
        return {
          title: change.to,
          detail: t('app.orderForms.changes.renamed', { from: change.from }),
        };
      case 'required':
        return {
          title: change.label,
          detail: t(
            change.required
              ? 'app.orderForms.changes.required'
              : 'app.orderForms.changes.optional',
          ),
        };
      case 'choiceAdded':
        return {
          title: change.label,
          detail: t('app.orderForms.changes.choiceAdded', {
            choice: change.choice,
          }),
        };
      case 'choiceRemoved':
        return {
          title: change.label,
          detail: t('app.orderForms.changes.choiceRemoved', {
            choice: change.choice,
          }),
        };
      case 'choicePrice':
        return {
          title: change.label,
          detail: t('app.orderForms.changes.choicePrice', {
            choice: change.choice,
            from: money.choicePrice(change.from),
            to: money.choicePrice(change.to),
          }),
        };
      case 'edited':
        return {
          title: change.label,
          detail: t('app.orderForms.changes.edited'),
        };
      case 'reordered':
        return {
          title: t('app.orderForms.changes.order'),
          detail: t('app.orderForms.changes.reordered'),
        };
    }
  };
  return (changes: FormChange[]): Line[] => {
    const lines: Line[] = [];
    for (const change of changes) {
      const { title, detail } = line(change);
      const last = lines[lines.length - 1];
      if (last?.title === title) last.details.push(detail);
      else lines.push({ title, details: [detail] });
    }
    return lines;
  };
}

function useProblemText() {
  const { t } = useTranslation('art');
  return (doc: BuilderDoc, problem: BuilderProblem) => {
    const field = doc.fields.find((item) => item.key === problem.fieldKey);
    const choice = field?.choices.find(
      (item) => item.key === problem.choiceKey,
    );
    const choiceName = choice?.label.trim();
    switch (problem.target) {
      case 'label':
        return t('app.orderForms.problems.label');
      case 'choiceLabel':
        return t('app.orderForms.problems.unnamedChoice');
      case 'amount':
        return choiceName
          ? t('app.orderForms.problems.amount', { choice: choiceName })
          : t('app.orderForms.price.missing');
      case 'maxAmount':
        return choiceName
          ? t('app.orderForms.problems.maxAmount', { choice: choiceName })
          : t('app.orderForms.price.topMissing');
      case 'choices':
        return t('app.orderForms.problems.choices');
      case 'range':
        return t('app.orderForms.problems.range');
    }
  };
}

/** Confirms what publishing changes, or lists what to fix first. */
export function OrderFormPublishDialog({
  open,
  formName,
  doc,
  changes,
  isFirst,
  problems,
  paymentProblem,
  money,
  failed,
  isPublishing,
  onClose,
  onPublish,
  onGoTo,
  onGoToPayments,
}: {
  open: boolean;
  formName: string;
  doc: BuilderDoc;
  changes: FormChange[];
  isFirst: boolean;
  problems: BuilderProblem[];
  /** Why the payment steps stop publishing, when they do */
  paymentProblem: string | null;
  money: OrderFormMoney;
  failed: boolean;
  isPublishing: boolean;
  onClose: () => void;
  onPublish: () => void;
  onGoTo: (fieldKey: string) => void;
  onGoToPayments: () => void;
}) {
  const { t } = useTranslation('art');
  const toLines = useChangeLines(money);
  const problemText = useProblemText();
  const fieldsWithProblems = [...new Set(problems.map((p) => p.fieldKey))];
  const hasProblems = fieldsWithProblems.length > 0 || !!paymentProblem;
  const problemCount = problems.length + (paymentProblem ? 1 : 0);
  const lines = isFirst ? [] : toLines(changes);

  const title = hasProblems
    ? t('app.orderForms.publishDialog.fix', { count: problemCount })
    : isFirst || changes.length === 0
      ? t('app.orderForms.publishDialog.titleFirst', { form: formName })
      : t('app.orderForms.publishDialog.title', {
          count: changes.length,
          form: formName,
        });

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto bg-surface sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg">{title}</DialogTitle>
          <DialogDescription
            className={hasProblems ? 'sr-only' : 'text-[15px] text-text-2'}
          >
            {t('app.orderForms.publishDialog.body')}
          </DialogDescription>
        </DialogHeader>

        {hasProblems ? (
          <ul className="space-y-2">
            {fieldsWithProblems.map((fieldKey) => {
              const field = doc.fields.find((item) => item.key === fieldKey);
              const first = problems.find((p) => p.fieldKey === fieldKey);
              const name = field?.label.trim() || t('app.orderForms.untitled');
              return (
                <li
                  key={fieldKey}
                  className="flex items-center gap-3 rounded-lg bg-destructive/10 p-3"
                >
                  <TriangleAlert
                    aria-hidden
                    className="size-5 shrink-0 text-destructive"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{name}</p>
                    {first && (
                      <p className="text-[13px] text-destructive">
                        {problemText(doc, first)}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onGoTo(fieldKey)}
                    className={OUTLINE_BUTTON_CLASS}
                  >
                    <ArrowRight aria-hidden />
                    {t('app.orderForms.publishDialog.goTo', { label: name })}
                  </Button>
                </li>
              );
            })}
            {paymentProblem && (
              <li className="flex items-center gap-3 rounded-lg bg-destructive/10 p-3">
                <TriangleAlert
                  aria-hidden
                  className="size-5 shrink-0 text-destructive"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">
                    {t('app.orderForms.stages.payments.title')}
                  </p>
                  <p className="text-[13px] text-destructive">
                    {paymentProblem}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onGoToPayments}
                  className={OUTLINE_BUTTON_CLASS}
                >
                  <ArrowRight aria-hidden />
                  {t('app.orderForms.publishDialog.goTo', {
                    label: t('app.orderForms.stages.payments.title'),
                  })}
                </Button>
              </li>
            )}
          </ul>
        ) : (
          lines.length > 0 && (
            <ul className="divide-y divide-border">
              {lines.map((line, index) => (
                <li key={`${line.title}-${index}`} className="py-3">
                  <p className="text-[15px] font-semibold">{line.title}</p>
                  {line.details.map((detail) => (
                    <p key={detail} className="nums text-[13px] text-text-2">
                      {detail}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          )
        )}

        {failed && !hasProblems && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-[15px] text-destructive"
          >
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t('app.orderForms.publishDialog.failed')}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className={OUTLINE_BUTTON_CLASS}
          >
            <X aria-hidden />
            {hasProblems
              ? t('app.orderForms.publishDialog.close')
              : t('app.orderForms.publishDialog.cancel')}
          </Button>
          {!hasProblems && (
            <Button
              type="button"
              onClick={onPublish}
              disabled={isPublishing}
              className={PRIMARY_BUTTON_CLASS}
            >
              <Send aria-hidden />
              {t('app.orderForms.publishDialog.confirm')}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
