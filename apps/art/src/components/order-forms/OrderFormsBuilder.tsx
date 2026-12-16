'use client';

import { useEffect, useId, useState } from 'react';
import { arrayMove } from '@dnd-kit/sortable';
import { Check, Send, Undo2 } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { OrderFormFieldConfigDto } from '@hatohui/models';
import {
  Button,
  ErrorState,
  Skeleton,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useToast,
} from '@hatohui/ui';
import { PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import {
  useOrderFormBuilder,
  useStartTypeForm,
} from '@/hooks/useOrderFormBuilder';
import { useOrderFormMoney } from '@/hooks/useOrderFormMoney';
import { useOrderFormScopes } from '@/hooks/useOrderFormScopes';
import { useStagePlan } from '@/hooks/useStagePlan';
import {
  duplicateField,
  newChoice,
  newField,
  restyle,
  type BuilderChoice,
  type BuilderDoc,
  type BuilderField,
  type QuestionStyle,
} from '@/lib/order-form-builder';
import { blocksPublishing } from '@/lib/stage-plan';
import type { QuestionActions } from './OrderFormQuestionEditor';
import { ExampleTagPicker, NO_EXAMPLES } from './ExampleTagPicker';
import { OrderFormNoForm } from './OrderFormNoForm';
import { OrderFormSetup } from './OrderFormSetup';
import { OrderFormPreview } from './OrderFormPreview';
import { OrderFormPricePanel } from './OrderFormPricePanel';
import { OrderFormPublishDialog } from './OrderFormPublishDialog';
import { OrderFormQuestionList } from './OrderFormQuestionList';
import { OrderFormSaveStatus } from './OrderFormSaveStatus';
import { OrderFormSegmented } from './OrderFormSegmented';
import { OrderFormTabs, type BuilderTab } from './OrderFormTabs';
import { OrderFormTypeChips } from './OrderFormTypeChips';
import { StagePlanEditor } from './stages/StagePlanEditor';

type Mode = 'edit' | 'preview';

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const mapField = (
  doc: BuilderDoc,
  key: string,
  recipe: (field: BuilderField) => BuilderField,
): BuilderDoc => ({
  ...doc,
  fields: doc.fields.map((field) =>
    field.key === key ? recipe(field) : field,
  ),
});

/** The artist's order forms: questions, prices, preview and publishing. */
export function OrderFormsBuilder() {
  const { t } = useTranslation('art');
  const toast = useToast();
  const scopes = useOrderFormScopes();
  const { scope, summary } = scopes;
  const ownForm = scopes.hasOwnForm(scope);
  const isFirst = summary?.publishedVersion == null;
  const builder = useOrderFormBuilder(
    scopes.artistId,
    scope,
    !scopes.isLoading && ownForm,
    !isFirst,
  );
  const starter = useStartTypeForm(scopes.artistId);
  const labels = useCommissionPriceLabels(scopes.catalog);
  const money = useOrderFormMoney(scopes.catalog.currency);
  const stagePlan = useStagePlan(scope, !scopes.isLoading && ownForm);
  const panelId = useId();

  const [mode, setMode] = useState<Mode>('edit');
  const [tab, setTab] = useState<BuilderTab>('questions');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishFailed, setPublishFailed] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const [setupFor, setSetupFor] = useState<string | null>(null);
  const { doc, change } = builder;
  const onStages = tab === 'stages';
  const undo = onStages ? stagePlan.undo : builder.undo;
  const undoLabel = onStages ? stagePlan.undoLabel : builder.undoLabel;

  const typeName = (id: string | null) =>
    id === null
      ? t('app.orderForms.defaultForm')
      : (scopes.types.find((type) => type.id === id)?.label ?? '');
  const typeTag = (id: string | null) =>
    id === null
      ? null
      : (scopes.types.find((type) => type.id === id)?.tagName ?? null);
  const nameOf = (field: BuilderField) =>
    field.label.trim() || t('app.orderForms.untitled');

  const pickScope = (next: typeof scope) => {
    scopes.setScope(next);
    setOpenKey(null);
    setStartFailed(false);
  };

  // Undo from the keyboard, unless a text box is handling its own undo.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        event.key.toLowerCase() === 'z' &&
        !isTyping(event.target)
      ) {
        event.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo]);

  const editLabel = (field: BuilderField) =>
    t('app.orderForms.history.edit', { label: nameOf(field) });

  const actionsFor = (field: BuilderField): QuestionActions => {
    const key = field.key;
    const changeChoice = (
      choiceKey: string,
      recipe: (choices: BuilderChoice[]) => BuilderChoice[],
      coalesce?: string,
    ) =>
      change(
        t('app.orderForms.history.choice', { label: nameOf(field) }),
        (current) =>
          mapField(current, key, (item) => ({
            ...item,
            choices: recipe(item.choices),
          })),
        coalesce,
      );
    return {
      patch: (patch, target) =>
        change(
          editLabel(field),
          (current) =>
            mapField(current, key, (item) => ({ ...item, ...patch })),
          ['label', 'help'].includes(target) ? `${key}:${target}` : undefined,
        ),
      config: (patch: Partial<OrderFormFieldConfigDto>, target) =>
        change(
          editLabel(field),
          (current) =>
            mapField(current, key, (item) => ({
              ...item,
              config: { ...item.config, ...patch },
            })),
          `${key}:config:${target}`,
        ),
      restyle: (style: QuestionStyle) =>
        change(editLabel(field), (current) =>
          mapField(current, key, (item) => restyle(item, style)),
        ),
      choices: {
        change: (choiceKey, patch) =>
          changeChoice(
            choiceKey,
            (choices) =>
              choices.map((choice) =>
                choice.key === choiceKey ? { ...choice, ...patch } : choice,
              ),
            `${key}:${choiceKey}:${Object.keys(patch).sort().join(',')}`,
          ),
        add: () => changeChoice('', (choices) => [...choices, newChoice()]),
        remove: (choiceKey) =>
          changeChoice(choiceKey, (choices) =>
            choices.filter((choice) => choice.key !== choiceKey),
          ),
        setMany: (many) =>
          change(editLabel(field), (current) =>
            mapField(current, key, (item) => ({
              ...item,
              kind: many ? 'MULTI_CHOICE' : 'SINGLE_CHOICE',
            })),
          ),
      },
      duplicate: () => {
        const copy = duplicateField(
          field,
          t('app.orderForms.toasts.copy', { label: nameOf(field) }),
        );
        change(
          t('app.orderForms.history.duplicate', { label: nameOf(field) }),
          (current) => {
            const index = current.fields.findIndex((item) => item.key === key);
            const fields = [...current.fields];
            fields.splice(index + 1, 0, copy);
            return { ...current, fields };
          },
        );
        setOpenKey(copy.key);
        toast.success(
          t('app.orderForms.toasts.duplicated', {
            label: nameOf(field),
            copy: copy.label,
          }),
          { label: t('app.orderForms.undo'), onClick: undo },
        );
      },
      remove: () => {
        change(
          t('app.orderForms.history.delete', { label: nameOf(field) }),
          (current) => ({
            ...current,
            fields: current.fields.filter((item) => item.key !== key),
          }),
        );
        setOpenKey(null);
        toast.success(
          t('app.orderForms.toasts.deleted', { label: nameOf(field) }),
          { label: t('app.orderForms.undo'), onClick: undo },
        );
      },
      done: () => setOpenKey(null),
    };
  };

  const addQuestion = (style: QuestionStyle, beforeKey: string | null) => {
    const field = newField(style, t('app.orderForms.newQuestion'));
    change(t('app.orderForms.history.add'), (current) => {
      const fields = [...current.fields];
      const index = beforeKey
        ? fields.findIndex((item) => item.key === beforeKey)
        : fields.length;
      fields.splice(index < 0 ? fields.length : index, 0, field);
      return { ...current, fields };
    });
    setOpenKey(field.key);
    setFocusKey(field.key);
  };

  const moveQuestion = (fromKey: string, toKey: string) => {
    const moved = doc?.fields.find((field) => field.key === fromKey);
    if (!moved) return;
    change(
      t('app.orderForms.history.move', { label: nameOf(moved) }),
      (current) => {
        const from = current.fields.findIndex((field) => field.key === fromKey);
        const to = current.fields.findIndex((field) => field.key === toKey);
        return { ...current, fields: arrayMove(current.fields, from, to) };
      },
    );
  };

  const goTo = (fieldKey: string) => {
    setPublishOpen(false);
    setTab('questions');
    setMode('edit');
    setOpenKey(fieldKey);
    setFocusKey(fieldKey);
    window.setTimeout(() => {
      document
        .getElementById(`question-row-${fieldKey}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const publish = async () => {
    setPublishFailed(false);
    const count = builder.changes.length;
    const ok = await builder.publish();
    if (!ok) {
      setPublishFailed(true);
      return;
    }
    setPublishOpen(false);
    toast.success(
      isFirst || count === 0
        ? t('app.orderForms.publishDialog.doneFirst')
        : t('app.orderForms.publishDialog.done', { count }),
    );
  };

  const finishSetup = async (setupDoc: BuilderDoc, publish: boolean) => {
    if (!scope) return;
    setStartFailed(false);
    const ok = await starter.start(scope, setupDoc, publish);
    if (!ok) {
      setStartFailed(true);
      return;
    }
    setSetupFor(null);
    if (publish) toast.success(t('app.orderForms.publishDialog.doneFirst'));
  };

  if (scopes.isError || builder.isError) {
    return (
      <ErrorState
        message={t('app.orderForms.loadError')}
        retry={{
          label: t('app.orderForms.retry'),
          onClick: () => {
            void scopes.retry();
            if (builder.isError) void builder.retry();
          },
        }}
      />
    );
  }

  const isLoading =
    scopes.isLoading || (ownForm && (builder.isLoading || !doc));
  const canPublish =
    !!doc &&
    (isFirst || builder.changes.length > 0 || !!summary?.hasUnpublishedChanges);
  const missingPrices = builder.problems.filter(
    (problem) => problem.target === 'amount' || problem.target === 'maxAmount',
  ).length;
  const paymentProblem =
    stagePlan.check && blocksPublishing(stagePlan.check)
      ? t('app.orderForms.stages.problem', {
          percent:
            stagePlan.check.kind === 'short' || stagePlan.check.kind === 'over'
              ? stagePlan.check.percent
              : 0,
        })
      : null;
  const visibleFields =
    doc?.fields.filter((field) => field.kind !== 'CONTACT') ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="font-serif text-2xl sm:text-3xl">
          {t('app.orderForms.title')}
        </h1>
        {ownForm && doc && (
          <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 sm:w-auto">
            <OrderFormSaveStatus
              status={builder.status}
              problemCount={builder.problems.length}
              changeCount={builder.changes.length}
              isFirst={isFirst}
              onRetry={builder.retrySave}
            />
            {undoLabel && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={undo}
                    aria-label={t('app.orderForms.undoWhat', {
                      what: undoLabel,
                    })}
                    className="h-11 rounded-lg px-3 text-[15px] font-semibold"
                  >
                    <Undo2 aria-hidden />
                    {t('app.orderForms.undo')}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {t('app.orderForms.undoWhat', { what: undoLabel })}
                </TooltipContent>
              </Tooltip>
            )}
            <div className="flex w-full items-center gap-3 sm:w-auto">
              {!onStages && (
                <OrderFormSegmented
                  className="flex-1 sm:flex-none"
                  label={t('app.orderForms.mode.label')}
                  value={mode}
                  options={[
                    { value: 'edit', label: t('app.orderForms.mode.edit') },
                    {
                      value: 'preview',
                      label: t('app.orderForms.mode.preview'),
                    },
                  ]}
                  onChange={setMode}
                />
              )}
              {canPublish ? (
                <Button
                  type="button"
                  onClick={() => {
                    setPublishFailed(false);
                    setPublishOpen(true);
                  }}
                  className={PRIMARY_BUTTON_CLASS}
                >
                  <Send aria-hidden />
                  {t('app.orderForms.publish')}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  disabled
                  className="h-11 rounded-lg px-5 text-[15px] font-semibold"
                >
                  <Check aria-hidden />
                  {t('app.orderForms.status.published')}
                </Button>
              )}
            </div>
          </div>
        )}
      </header>

      {!scopes.isLoading && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <OrderFormTypeChips
            types={scopes.types}
            scope={scope}
            showDefault={scopes.showDefault}
            onPick={pickScope}
          />
          {ownForm && doc && (
            <div className="flex items-center gap-3">
              <span className="text-[15px] text-text-2">
                {t('app.orderForms.examples.label')}
              </span>
              <ExampleTagPicker
                value={
                  doc.examplesHidden
                    ? NO_EXAMPLES
                    : (doc.exampleTag ?? typeTag(scope))
                }
                label={t('app.orderForms.examples.label')}
                placeholder={t('app.orderForms.examples.pick')}
                noneLabel={t('app.orderForms.examples.none')}
                onChange={(next) =>
                  change(t('app.orderForms.history.examples'), (current) =>
                    next === NO_EXAMPLES
                      ? { ...current, examplesHidden: true }
                      : { ...current, exampleTag: next, examplesHidden: false },
                  )
                }
                className="max-w-56"
              />
            </div>
          )}
        </div>
      )}

      {!scopes.isLoading && ownForm && doc && (
        <OrderFormTabs
          label={t('app.orderForms.tabs.label')}
          value={tab}
          panelId={panelId}
          tabs={[
            { value: 'questions', label: t('app.orderForms.tabs.questions') },
            { value: 'stages', label: t('app.orderForms.tabs.stages') },
          ]}
          onChange={setTab}
        />
      )}

      <div
        id={panelId}
        role={ownForm && doc ? 'tabpanel' : undefined}
        aria-labelledby={ownForm && doc ? `${panelId}-${tab}` : undefined}
      >
        {isLoading ? (
          <div
            aria-busy
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]"
          >
            <div className="space-y-2">
              {[0, 1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-16 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-48 rounded-xl" />
          </div>
        ) : !ownForm && scope && setupFor === scope ? (
          <OrderFormSetup
            typeName={typeName(scope)}
            base={starter.base}
            isLoading={starter.isBaseLoading}
            isError={starter.isBaseError}
            onRetry={starter.retryBase}
            money={money}
            isSaving={starter.isStarting}
            failed={startFailed}
            onCancel={() => {
              setStartFailed(false);
              setSetupFor(null);
            }}
            onFinish={(setupDoc, publish) =>
              void finishSetup(setupDoc, publish)
            }
          />
        ) : !ownForm && scope ? (
          <OrderFormNoForm
            typeName={typeName(scope)}
            isStarting={false}
            failed={false}
            onMake={() => {
              setStartFailed(false);
              setSetupFor(scope);
            }}
            onEditDefault={() => pickScope(null)}
          />
        ) : doc && builder.price ? (
          onStages ? (
            <StagePlanEditor
              plan={stagePlan}
              scope={scope}
              typeName={typeName(scope)}
              types={scopes.types}
              money={money}
            />
          ) : mode === 'preview' ? (
            <OrderFormPreview doc={doc} money={money} labels={labels} />
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              <OrderFormQuestionList
                fields={visibleFields}
                openKey={openKey}
                focusKey={focusKey}
                problems={builder.problems}
                money={money}
                actionsFor={actionsFor}
                onOpen={(key) => {
                  setOpenKey(key);
                  setFocusKey(null);
                }}
                onMove={moveQuestion}
                onAdd={addQuestion}
              />
              <aside className="lg:sticky lg:top-6">
                <OrderFormPricePanel
                  price={builder.price}
                  basePrice={doc.basePrice}
                  missingPrices={missingPrices}
                  money={money}
                  onBasePrice={(basePrice) =>
                    change(
                      t('app.orderForms.history.basePrice'),
                      (current) => ({ ...current, basePrice }),
                      'basePrice',
                    )
                  }
                />
              </aside>
            </div>
          )
        ) : null}
      </div>

      {doc && (
        <OrderFormPublishDialog
          open={publishOpen}
          formName={typeName(scope)}
          doc={doc}
          changes={builder.changes}
          isFirst={isFirst}
          problems={builder.problems}
          paymentProblem={paymentProblem}
          money={money}
          failed={publishFailed}
          isPublishing={builder.isPublishing}
          onClose={() => setPublishOpen(false)}
          onPublish={() => void publish()}
          onGoTo={goTo}
          onGoToPayments={() => {
            setPublishOpen(false);
            setTab('stages');
          }}
        />
      )}
    </div>
  );
}
