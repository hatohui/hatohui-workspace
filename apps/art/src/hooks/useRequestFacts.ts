'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionDto } from '@hatohui/models';
import { EMAIL_CONTACT_PLATFORM } from '@/constants/commission';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import {
  firstReference,
  isRush,
  plainText,
  requestSummary,
} from '@/lib/requests-inbox';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/// What a request card or row says about one request
export function useRequestFacts() {
  const { t, i18n } = useTranslation('art');
  const format = useCommissionFormatters();
  const [now] = useState(() => Date.now());
  const relative = new Intl.RelativeTimeFormat(i18n.language, {
    numeric: 'auto',
    style: 'narrow',
  });

  const ago = (value: string) => {
    const elapsed = now - new Date(value).getTime();
    if (elapsed < MINUTE_MS) return relative.format(0, 'second');
    if (elapsed < HOUR_MS)
      return relative.format(-Math.floor(elapsed / MINUTE_MS), 'minute');
    if (elapsed < DAY_MS)
      return relative.format(-Math.floor(elapsed / HOUR_MS), 'hour');
    return relative.format(-Math.floor(elapsed / DAY_MS), 'day');
  };
  const capitalize = (value: string) =>
    value.charAt(0).toLocaleUpperCase(i18n.language) + value.slice(1);

  return (commission: CommissionDto) => {
    const type = format.type(
      commission.commissionTypeKey,
      commission.commissionTypeLabel,
    );
    const platform = commission.contactPlatform;
    const contact =
      platform && platform !== EMAIL_CONTACT_PLATFORM && commission.contactValue
        ? `${commission.contactValue} · ${capitalize(platform)}`
        : `${commission.clientEmail} · ${t('app.inbox.card.email')}`;
    const rush = isRush(commission);
    return {
      id: commission.id,
      href: `/app/commissions/${commission.id}`,
      name: commission.clientName,
      contact,
      type,
      summary: requestSummary(commission, type),
      idea: plainText(commission.idea),
      reference: firstReference(commission),
      rush,
      price:
        commission.quote != null
          ? format.money(commission.quote, commission.currency)
          : format.range(
              commission.estimateLow,
              commission.estimateHigh,
              commission.currency,
            ),
      deadline: commission.deadline
        ? t('app.inbox.card.by', {
            date: format.shortDate(commission.deadline),
          })
        : t('app.inbox.card.noRush'),
      isUrgent: rush,
      sentAgo: capitalize(ago(commission.createdAt)),
      changedAgo: ago(commission.statusChangedAt),
      quoteSentOn: commission.quoteSentAt
        ? format.shortDate(commission.quoteSentAt)
        : null,
      quoteDraft: commission.quoteDraft,
      declineEmailSent: commission.declineEmailSentAt != null,
    };
  };
}

export type RequestFacts = ReturnType<ReturnType<typeof useRequestFacts>>;
