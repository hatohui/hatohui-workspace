'use client';

import { useEffect } from 'react';
import { useTranslation } from '@hatohui/i18n';
import { useAuth } from '@hatohui/libs';
import { QUEUE_ROUTE, queueOrderPath } from '@/constants/queue';
import type { useCommissionOrder } from './useCommissionOrder';

type Order = ReturnType<typeof useCommissionOrder>;

export function useOrderSent(order: Order) {
  const { t } = useTranslation('art');
  const { user } = useAuth();
  const { form, summary, examples } = order;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const name = form.state.clientName.trim() || user?.name || '';
  const email = form.state.matchedIdentity ? '' : form.state.clientEmail.trim();
  const total =
    summary.total &&
    (form.pricing.estimateMode === 'exact'
      ? summary.total
      : t('commission.sent.about', { total: summary.total }));
  const details = [form.orderPublicCode, summary.title, summary.subtitle, total]
    .filter(Boolean)
    .join(' · ');

  return {
    title: name
      ? t('commission.sent.title', { name })
      : t('commission.sent.titleNoName'),
    email,
    accessCode: form.orderAccessCode,
    orderHref: form.orderAccessCode
      ? queueOrderPath(form.orderAccessCode)
      : QUEUE_ROUTE,
    isSignedIn: Boolean(user),
    picture: examples.items[0] ?? null,
    request: details ? t('commission.sent.request', { details }) : null,
  };
}
