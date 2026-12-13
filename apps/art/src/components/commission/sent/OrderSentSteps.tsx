'use client';

import { CreditCard, Mail, MessageSquare } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { ORDER_SENT_STEPS } from '@/constants/commission';

const ICONS = { mail: Mail, card: CreditCard, chat: MessageSquare };

export function OrderSentSteps() {
  const { t } = useTranslation('art');

  return (
    <section aria-labelledby="order-sent-coming" className="space-y-4">
      <h2 id="order-sent-coming" className="text-[15px] font-semibold">
        {t('commission.sent.comingTitle')}
      </h2>
      <ol className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-6">
        {ORDER_SENT_STEPS.map(({ key, icon }) => {
          const Icon = ICONS[icon];
          return (
            <li key={key} className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sunken">
                <Icon className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block text-[15px] font-medium">
                  {t(`commission.sent.steps.${key}.title`)}
                </span>
                <span className="mt-0.5 block text-[13px] text-text-2">
                  {t(`commission.sent.steps.${key}.body`)}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
