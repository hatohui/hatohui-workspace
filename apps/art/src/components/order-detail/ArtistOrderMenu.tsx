'use client';

import { useState, type FormEvent } from 'react';
import { Ban, KeyRound, MoreHorizontal, Plus, Tag } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionDetailDto } from '@hatohui/models';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Switch,
  cn,
  useToast,
} from '@hatohui/ui';
import { CommissionPasscodePanel } from '@/components/commission/CommissionPasscodePanel';
import { AddOrderDialog } from '@/components/shared/AddOrderDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import {
  FIELD_CLASS,
  OUTLINE_BUTTON_CLASS,
  POPOVER_CLASS,
  PRIMARY_BUTTON_CLASS,
  SITE_MENU_ROW_CLASS,
} from '@/constants/ui';
import type { useCommissionDetail } from '@/hooks/useCommissionDetail';

type Dialogs = 'passcode' | 'price' | 'cancel' | 'add' | null;

export function ArtistOrderMenu({
  commission,
  detail,
}: {
  commission: CommissionDetailDto;
  detail: ReturnType<typeof useCommissionDetail>;
}) {
  const { t } = useTranslation('art');
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<Dialogs>(null);
  const [price, setPrice] = useState('');

  const closed = ['DECLINED', 'CANCELLED', 'COMPLETED'].includes(
    commission.status,
  );
  const canCancel = !closed && commission.status !== 'PENDING';

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      return true;
    } catch {
      toast.error(t('commission.artistOrder.saveFailed'));
      return false;
    }
  };

  const show = (next: Dialogs) => {
    setOpen(false);
    if (next === 'price') {
      setPrice(commission.quote != null ? String(commission.quote / 100) : '');
    }
    setDialog(next);
  };

  const amount = Number(price);
  const priceValid =
    price.trim() !== '' && Number.isFinite(amount) && amount >= 0;

  const savePrice = async (event: FormEvent) => {
    event.preventDefault();
    if (!priceValid) return;
    const ok = await run(() =>
      detail.setQuote({ quote: Math.round(amount * 100) }),
    );
    if (ok) setDialog(null);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            aria-label={t('commission.artistOrder.menu.label')}
            className="size-11 shrink-0 rounded-lg border-control bg-field shadow-none hover:bg-sunken dark:bg-field"
          >
            <MoreHorizontal aria-hidden className="size-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className={cn(POPOVER_CLASS, 'w-72')}>
          <label className={cn(SITE_MENU_ROW_CLASS, 'justify-between')}>
            {t('commission.artistOrder.menu.queue')}
            <Switch
              checked={!commission.isHiddenInQueue}
              onCheckedChange={(checked) =>
                void run(() => detail.setVisibility(!checked))
              }
            />
          </label>
          <label className={cn(SITE_MENU_ROW_CLASS, 'justify-between')}>
            {t('commission.artistOrder.menu.gallery')}
            <Switch
              checked={commission.allowGalleryPost}
              onCheckedChange={(checked) =>
                void run(() => detail.setAllowGalleryPost(checked))
              }
            />
          </label>
          <div className="my-1 h-px bg-edge" aria-hidden />
          <button
            type="button"
            onClick={() => show('passcode')}
            className={SITE_MENU_ROW_CLASS}
          >
            <KeyRound aria-hidden className="size-4" />
            {t('commission.artistOrder.menu.passcode')}
          </button>
          {!closed && (
            <button
              type="button"
              onClick={() => show('price')}
              className={SITE_MENU_ROW_CLASS}
            >
              <Tag aria-hidden className="size-4" />
              {t('commission.artistOrder.menu.price')}
            </button>
          )}
          <button
            type="button"
            onClick={() => show('add')}
            className={SITE_MENU_ROW_CLASS}
          >
            <Plus aria-hidden className="size-4" />
            {t('addOrder.open')}
          </button>
          {canCancel && (
            <button
              type="button"
              onClick={() => show('cancel')}
              className={cn(SITE_MENU_ROW_CLASS, 'text-destructive')}
            >
              <Ban aria-hidden className="size-4" />
              {t('commission.artistOrder.menu.cancel')}
            </button>
          )}
        </PopoverContent>
      </Popover>

      <Dialog
        open={dialog === 'passcode'}
        onOpenChange={(next) => !next && setDialog(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('commission.artistOrder.menu.passcode')}
            </DialogTitle>
          </DialogHeader>
          <CommissionPasscodePanel
            commissionId={commission.id}
            source={commission.passcodeSource}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === 'price'}
        onOpenChange={(next) => !next && setDialog(null)}
      >
        <DialogContent>
          <form
            onSubmit={(event) => void savePrice(event)}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>
                {t('commission.artistOrder.menu.price')}
              </DialogTitle>
            </DialogHeader>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-semibold">
                {t('commission.artistOrder.price.label', {
                  currency: commission.currency,
                })}
              </span>
              <Input
                autoFocus
                inputMode="decimal"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                aria-invalid={price.trim() !== '' && !priceValid}
                className={cn(FIELD_CLASS, 'nums')}
              />
            </label>
            <p className="text-[15px] text-text-2">
              {t('commission.artistOrder.price.hint')}
            </p>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialog(null)}
                className={OUTLINE_BUTTON_CLASS}
              >
                {t('commission.artistOrder.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={!priceValid}
                className={PRIMARY_BUTTON_CLASS}
              >
                {t('commission.artistOrder.price.save')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AddOrderDialog
        client={{
          name: commission.clientName,
          email: commission.clientEmail,
          contactPlatform: commission.contactPlatform,
          contactValue: commission.contactValue,
        }}
        open={dialog === 'add'}
        onOpenChange={(next) => !next && setDialog(null)}
      />

      <ConfirmDialog
        open={dialog === 'cancel'}
        onOpenChange={(next) => !next && setDialog(null)}
        title={t('commission.artistOrder.cancelTitle', {
          name: commission.clientName,
        })}
        description={t('commission.artistOrder.cancelBody', {
          name: commission.clientName,
        })}
        confirmLabel={t('commission.artistOrder.menu.cancel')}
        cancelLabel={t('commission.artistOrder.keep')}
        onConfirm={() => void run(() => detail.setStatus('CANCELLED'))}
      />
    </>
  );
}
