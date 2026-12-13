'use client';

import { Send } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CreateCommissionProgressDtoVisibility as Visibility } from '@hatohui/models';
import {
  Button,
  Checkbox,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  cn,
} from '@hatohui/ui';
import {
  CARD_CLASS,
  FIELD_CLASS,
  MENU_ITEM_CLASS,
  POPOVER_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import type { useProgressPostForm } from '@/hooks/useProgressPostForm';
import { OrderImageTiles } from './OrderImageTiles';

export const ORDER_COMPOSER_TITLE_ID = 'order-update-title';

export function OrderUpdateComposer({
  form,
  clientName,
  defaultTitle,
}: {
  form: ReturnType<typeof useProgressPostForm>;
  clientName: string;
  defaultTitle: string | undefined;
}) {
  const { t } = useTranslation('art');

  return (
    <form
      aria-label={t('commission.artistOrder.composer.label')}
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
      className={cn(CARD_CLASS, 'space-y-3 px-5 py-5 sm:px-6')}
    >
      <Input
        id={ORDER_COMPOSER_TITLE_ID}
        value={form.title}
        onChange={(event) => form.setTitle(event.target.value)}
        placeholder={
          defaultTitle ?? t('commission.artistOrder.composer.titlePlaceholder')
        }
        aria-label={t('commission.artistOrder.composer.titleLabel')}
        className={FIELD_CLASS}
      />
      <Textarea
        value={form.description}
        onChange={(event) => form.setDescription(event.target.value)}
        onPaste={form.inline.onPaste}
        onDrop={form.inline.onDrop}
        placeholder={t('commission.artistOrder.composer.bodyPlaceholder', {
          name: clientName,
        })}
        aria-label={t('commission.artistOrder.composer.bodyLabel')}
        className="min-h-24 rounded-lg border-control bg-field text-[15px] shadow-none md:text-[15px] dark:bg-field"
      />
      <OrderImageTiles
        files={form.files}
        onChange={form.setFiles}
        isLocked={form.isBusy}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
        <Select
          value={form.visibility}
          onValueChange={(value) => form.setVisibility(value as Visibility)}
        >
          <SelectTrigger
            aria-label={t('commission.artistOrder.composer.whoSees')}
            className={cn(FIELD_CLASS, 'w-auto min-w-40 gap-2')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={POPOVER_CLASS}>
            <SelectItem value="CLIENT" className={MENU_ITEM_CLASS}>
              {t('commission.artistOrder.composer.visibleTo', {
                name: clientName,
              })}
            </SelectItem>
            <SelectItem value="INTERNAL" className={MENU_ITEM_CLASS}>
              {t('commission.artistOrder.onlyYou')}
            </SelectItem>
          </SelectContent>
        </Select>
        {form.visibility === 'CLIENT' && (
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]">
            <Checkbox
              checked={form.requestsApproval}
              onCheckedChange={(checked) =>
                form.setRequestsApproval(checked === true)
              }
              className="size-5 border-control"
            />
            {t('commission.artistOrder.composer.askApproval', {
              name: clientName,
            })}
          </label>
        )}
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px]">
          <Checkbox
            checked={form.isFinal}
            onCheckedChange={(checked) => form.setIsFinal(checked === true)}
            className="size-5 border-control"
          />
          {t('commission.artistOrder.composer.final')}
        </label>
        <Button
          type="submit"
          disabled={!form.canPost}
          className={cn(PRIMARY_BUTTON_CLASS, 'ml-auto gap-2')}
        >
          <Send aria-hidden className="size-4" />
          {t('commission.artistOrder.composer.post')}
        </Button>
      </div>
    </form>
  );
}
