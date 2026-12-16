'use client';

import { useTranslation } from '@hatohui/i18n';
import { FIELD_SCOPE_CLASS } from '@/constants/ui';
import type { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { OrderDraftNotice } from '../OrderDraftNotice';
import { OrderMoreNote } from '../OrderMoreNote';
import { OrderDesktopStep } from './OrderDesktopStep';
import { OrderDesktopBar } from './OrderDesktopBar';

export function OrderDesktopLayout({
  order,
}: {
  order: ReturnType<typeof useCommissionOrder>;
}) {
  const { t } = useTranslation('art');
  const { form, summary } = order;

  return (
    <div className="mx-auto max-w-[1216px] px-6 pt-10 pb-40">
      <h1 className="mb-6 truncate text-[15px] font-semibold">
        {summary.title ?? t('commission.form.title')}
      </h1>
      {form.isDraftRestored && (
        <div className="mb-6">
          <OrderDraftNotice
            onClear={() => order.setIsClearOpen(true)}
            onDismiss={form.dismissDraftNotice}
          />
        </div>
      )}
      <OrderMoreNote form={form} className="mb-6" />
      <form noValidate className={FIELD_SCOPE_CLASS} onSubmit={order.onSubmit}>
        <OrderDesktopStep order={order} />
        <OrderDesktopBar order={order} />
      </form>
    </div>
  );
}
