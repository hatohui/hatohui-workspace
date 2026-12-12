'use client';

import { useTranslation } from '@hatohui/i18n';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

export function OrderClearDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation('art');

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('commission.form.clearTitle')}
      description={t('commission.form.clearDescription')}
      confirmLabel={t('commission.form.clear')}
      cancelLabel={t('commission.order.keep')}
      onConfirm={onConfirm}
    />
  );
}
