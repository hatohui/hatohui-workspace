'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, EyeOff, Pencil, Plus, Undo2 } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { OrderStageDto } from '@hatohui/models';
import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  cn,
  useToast,
} from '@hatohui/ui';
import {
  FIELD_CLASS,
  POPOVER_CLASS,
  PRIMARY_BUTTON_CLASS,
  SITE_MENU_ROW_CLASS,
} from '@/constants/ui';
import type { OrderPlanAdmin } from '@/hooks/useOrderPlanAdmin';

const LABEL_MAX = 60;

type Mode = 'menu' | 'rename' | 'add';

/** A stage on the strip; when the plan can change, it opens its actions. */
export function OrderStageMenu({
  stage,
  admin,
  editable,
  canMove,
  children,
}: {
  stage: OrderStageDto;
  admin: OrderPlanAdmin;
  editable: boolean;
  canMove: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation('art');
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('menu');
  const [text, setText] = useState('');

  if (!editable) return <div className="mt-2">{children}</div>;

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      setOpen(false);
    } catch {
      toast.error(t('commission.artistOrder.saveFailed'));
    }
  };

  const openChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setMode('menu');
      setText('');
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const label = text.trim();
    if (!label) return;
    void run(() =>
      mode === 'rename'
        ? admin.renameStage(stage.id, label)
        : admin.addStage(label, stage.id),
    );
  };

  const isSkipped = stage.state === 'SKIPPED';

  return (
    <Popover open={open} onOpenChange={openChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t('commission.artistOrder.stage.open', {
            label: stage.label,
          })}
          className="mt-1 block min-h-11 w-full cursor-pointer rounded-lg py-1 pr-1 text-left transition-colors hover:bg-sunken focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className={cn(POPOVER_CLASS, 'w-64')}>
        {mode === 'menu' ? (
          <div className="flex flex-col">
            {canMove && stage.state !== 'CURRENT' && !isSkipped && (
              <button
                type="button"
                disabled={admin.isBusy}
                onClick={() => void run(() => admin.moveTo(stage.id))}
                className={SITE_MENU_ROW_CLASS}
              >
                <ArrowRight aria-hidden className="size-4" />
                {t('commission.artistOrder.stage.workOn')}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setText(stage.label);
                setMode('rename');
              }}
              className={SITE_MENU_ROW_CLASS}
            >
              <Pencil aria-hidden className="size-4" />
              {t('commission.artistOrder.stage.rename')}
            </button>
            <button
              type="button"
              disabled={admin.isBusy}
              onClick={() =>
                void run(() => admin.setSkipped(stage.id, !isSkipped))
              }
              className={SITE_MENU_ROW_CLASS}
            >
              {isSkipped ? (
                <Undo2 aria-hidden className="size-4" />
              ) : (
                <EyeOff aria-hidden className="size-4" />
              )}
              {t(
                isSkipped
                  ? 'commission.artistOrder.stage.bringBack'
                  : 'commission.artistOrder.stage.skip',
              )}
            </button>
            <button
              type="button"
              onClick={() => setMode('add')}
              className={SITE_MENU_ROW_CLASS}
            >
              <Plus aria-hidden className="size-4" />
              {t('commission.artistOrder.stage.addAfter')}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-2 p-1.5">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-semibold">
                {t(
                  mode === 'rename'
                    ? 'commission.artistOrder.stage.nameLabel'
                    : 'commission.artistOrder.stage.newLabel',
                )}
              </span>
              <Input
                autoFocus
                value={text}
                maxLength={LABEL_MAX}
                onChange={(event) => setText(event.target.value)}
                className={FIELD_CLASS}
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                className="h-11 rounded-lg px-3 text-[15px]"
                onClick={() => setMode('menu')}
              >
                {t('common:back')}
              </Button>
              <Button
                type="submit"
                disabled={!text.trim() || admin.isBusy}
                className={PRIMARY_BUTTON_CLASS}
              >
                {t(
                  mode === 'rename'
                    ? 'commission.artistOrder.stage.save'
                    : 'commission.artistOrder.stage.add',
                )}
              </Button>
            </div>
          </form>
        )}
      </PopoverContent>
    </Popover>
  );
}
