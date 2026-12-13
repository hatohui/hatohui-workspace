'use client';

import Link from 'next/link';
import { Inbox } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Spinner, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import { COMMISSION_ROUTE } from '@/constants/navigation';
import { SignInStateIcon } from '@/components/auth/SignInStateIcon';

export function MyOrdersEmpty({
  email,
  isSwitching,
  onSwitchEmail,
}: {
  email: string;
  isSwitching: boolean;
  onSwitchEmail: () => void;
}) {
  const { t } = useTranslation('art');

  return (
    <section className={cn(CARD_CLASS, 'max-w-md space-y-4 p-6')}>
      <SignInStateIcon icon={Inbox} />
      <div className="space-y-1.5">
        <h2 className="font-serif text-[26px] leading-tight font-semibold break-words">
          {email
            ? t('queue.mine.noneTitle', { email })
            : t('queue.mine.noneTitleNoEmail')}
        </h2>
        <p className="text-[15px] text-text-2">{t('queue.mine.noneBody')}</p>
      </div>
      <div className="grid gap-3">
        <Button
          type="button"
          className={PRIMARY_BUTTON_CLASS}
          disabled={isSwitching}
          onClick={onSwitchEmail}
        >
          {isSwitching && <Spinner />}
          {t('queue.mine.switchEmail')}
        </Button>
        <Button asChild variant="outline" className={OUTLINE_BUTTON_CLASS}>
          <Link href={COMMISSION_ROUTE}>{t('queue.mine.request')}</Link>
        </Button>
      </div>
    </section>
  );
}
