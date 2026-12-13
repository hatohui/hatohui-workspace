'use client';

import { useTranslation } from '@hatohui/i18n';
import type { MyCommissionDto } from '@hatohui/models';
import { useCommissionFormatters } from './useCommissionFormatters';

export function useMyOrderLabels() {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();

  return {
    type: (order: MyCommissionDto) =>
      format.type(order.commissionTypeKey, order.commissionTypeLabel),
    where: (order: MyCommissionDto) =>
      order.queue
        ? `${t(`queue.stage.${order.queue.stage}`)} · ${t('queue.mine.inLine', {
            count: order.queue.position,
            ordinal: true,
          })}`
        : t(`commission.status.${order.status}`),
    waiting: (order: MyCommissionDto) =>
      order.quoteSentAt
        ? t('queue.mine.quoteSent', { date: format.date(order.quoteSentAt) })
        : t('queue.mine.requestSent', { date: format.date(order.createdAt) }),
    due: (order: MyCommissionDto) =>
      order.deadline
        ? t('queue.mine.dueBy', { date: format.date(order.deadline) })
        : null,
    delivered: (order: MyCommissionDto) =>
      format.date(order.deliveredAt ?? order.createdAt),
  };
}
