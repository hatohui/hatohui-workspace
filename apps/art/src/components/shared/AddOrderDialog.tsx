'use client';

import { useId, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@hatohui/i18n';
import {
  getCommissionsQueryKey,
  useCommissionTypesByArtist,
  useCreatePrivateCommission,
} from '@hatohui/models';
import { useAuth } from '@hatohui/libs';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  cn,
  useToast,
} from '@hatohui/ui';
import {
  FIELD_CLASS,
  MENU_ITEM_CLASS,
  POPOVER_CLASS,
  PRIMARY_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { textDoc } from '@/lib/terms';

const NO_TYPE = 'none';
const IDEA_MAX = 4000;

export interface AddOrderClient {
  name: string;
  email: string;
  contactPlatform?: string | null;
  contactValue?: string | null;
}

/** The artist adds an order for a client they already have. */
export function AddOrderDialog({
  client,
  open,
  onOpenChange,
  onAdded,
}: {
  client: AddOrderClient;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded?: () => void;
}) {
  const { t } = useTranslation('art');
  const ids = { type: useId(), idea: useId(), date: useId(), error: useId() };
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const format = useCommissionFormatters();
  const { user } = useAuth();
  const types = useCommissionTypesByArtist(user?.id ?? '', {
    query: { enabled: open && Boolean(user) },
  });
  const create = useCreatePrivateCommission();
  const [typeId, setTypeId] = useState(NO_TYPE);
  const [idea, setIdea] = useState('');
  const [deadline, setDeadline] = useState('');
  const [touched, setTouched] = useState(false);
  const [failed, setFailed] = useState(false);

  const ideaMissing = !idea.trim();
  const typeOptions = types.data?.data ?? [];

  const reset = () => {
    setTypeId(NO_TYPE);
    setIdea('');
    setDeadline('');
    setTouched(false);
    setFailed(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (ideaMissing || !user) return;
    setFailed(false);
    try {
      const response = await create.mutateAsync({
        data: {
          artistId: user.id,
          clientName: client.name,
          clientEmail: client.email,
          contactPlatform: client.contactPlatform ?? undefined,
          contactValue: client.contactValue ?? undefined,
          commissionTypeId: typeId === NO_TYPE ? undefined : typeId,
          idea: textDoc(idea.trim().split(/\n{2,}/)),
          deadline: deadline || undefined,
          isPublic: false,
        },
      });
      await queryClient.invalidateQueries({
        queryKey: getCommissionsQueryKey(),
      });
      toast.success(t('addOrder.added', { name: client.name }));
      onAdded?.();
      onOpenChange(false);
      reset();
      router.push(`/app/commissions/${response.data.id}`);
    } catch {
      setFailed(true);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (create.isPending) return;
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DialogContent className="bg-surface sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">
            {t('addOrder.title')}
          </DialogTitle>
          <DialogDescription className="text-[15px] break-all text-text-2">
            {t('addOrder.for', { name: client.name, email: client.email })}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => void submit(event)}
          className="space-y-5"
        >
          {typeOptions.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor={ids.type}
                className="block text-[15px] font-semibold"
              >
                {t('addOrder.type')}
              </label>
              <Select value={typeId} onValueChange={setTypeId}>
                <SelectTrigger
                  id={ids.type}
                  className={cn(FIELD_CLASS, 'h-11 w-full')}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={POPOVER_CLASS}>
                  <SelectItem value={NO_TYPE} className={MENU_ITEM_CLASS}>
                    {t('addOrder.noType')}
                  </SelectItem>
                  {typeOptions.map((type) => (
                    <SelectItem
                      key={type.id}
                      value={type.id}
                      className={MENU_ITEM_CLASS}
                    >
                      {format.type(type.key, type.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-1.5">
            <label
              htmlFor={ids.idea}
              className="block text-[15px] font-semibold"
            >
              {t('addOrder.idea')}
            </label>
            <Textarea
              id={ids.idea}
              rows={4}
              maxLength={IDEA_MAX}
              value={idea}
              placeholder={t('addOrder.ideaPlaceholder')}
              aria-invalid={touched && ideaMissing ? true : undefined}
              aria-describedby={touched && ideaMissing ? ids.error : undefined}
              onChange={(event) => setIdea(event.target.value)}
              className={FIELD_CLASS}
            />
            {touched && ideaMissing && (
              <p id={ids.error} className="text-[13px] text-destructive">
                {t('addOrder.ideaRequired')}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor={ids.date}
              className="block text-[15px] font-semibold"
            >
              {t('addOrder.deadline')}{' '}
              <span className="font-normal text-text-2">
                {t('addOrder.optional')}
              </span>
            </label>
            <Input
              id={ids.date}
              type="date"
              value={deadline}
              onChange={(event) => setDeadline(event.target.value)}
              className={cn(FIELD_CLASS, 'nums h-11 sm:w-56')}
            />
          </div>
          <p className="text-[14px] text-text-2">{t('addOrder.hint')}</p>
          {failed && (
            <p role="alert" className="text-[14px] text-destructive">
              {t('addOrder.failed')}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              disabled={create.isPending}
              className={QUIET_BUTTON_CLASS}
              onClick={() => {
                onOpenChange(false);
                reset();
              }}
            >
              {t('addOrder.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={create.isPending}
              className={PRIMARY_BUTTON_CLASS}
            >
              {create.isPending ? t('addOrder.adding') : t('addOrder.submit')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
