'use client';

import Link from 'next/link';
import { ArrowLeft, Clock, Lock, Mail, Search } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useAuth } from '@hatohui/libs';
import { Button, Spinner, cn } from '@hatohui/ui';
import { FindMyOrderDialog } from '@/components/queue/FindMyOrderDialog';
import { StateCard } from '@/components/shared/StateCard';
import { QUEUE_ROUTE } from '@/constants/queue';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { useFindMyOrder } from '@/hooks/useFindMyOrder';

/** The signed-in account is not the one this order was sent with. */
export function ClientTiedNotice({ viewerEmail }: { viewerEmail: string }) {
  const { t } = useTranslation('art');
  const find = useFindMyOrder();

  return (
    <section
      aria-labelledby="client-tied-title"
      className={cn(
        CARD_CLASS,
        'flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 sm:px-6',
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sunken text-text-2">
        <Lock aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-56">
        <h2 id="client-tied-title" className="text-[15px] font-semibold">
          {t('orders.page.tied.title')}
        </h2>
        <p className="text-[14px] break-words text-text-2">
          {t('orders.page.tied.body', { email: viewerEmail })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild className={OUTLINE_BUTTON_CLASS}>
          <Link href={QUEUE_ROUTE}>{t('queue.mine.title')}</Link>
        </Button>
        <Button
          disabled={find.isSwitching}
          onClick={() => void find.switchEmail()}
          className={PRIMARY_BUTTON_CLASS}
        >
          {find.isSwitching && <Spinner />}
          {t('queue.mine.switchEmail')}
        </Button>
      </div>
      <FindMyOrderDialog find={find} />
    </section>
  );
}

/** The link is wrong or old, or the order is gone. */
export function ClientOrderMissing() {
  const { t } = useTranslation('art');
  const { user } = useAuth();
  const find = useFindMyOrder();

  return (
    <>
      <StateCard
        title={t('orders.page.missing.title')}
        body={t('orders.page.missing.body')}
        className="min-h-0 lg:min-h-0"
        action={
          <div className="flex flex-wrap justify-center gap-3">
            {!user && (
              <Button onClick={find.open} className={PRIMARY_BUTTON_CLASS}>
                <Mail aria-hidden />
                {t('orders.page.missing.signIn')}
              </Button>
            )}
            <Button variant="outline" asChild className={OUTLINE_BUTTON_CLASS}>
              <Link href={QUEUE_ROUTE}>
                <ArrowLeft aria-hidden />
                {user ? t('queue.mine.title') : t('orders.page.missing.back')}
              </Link>
            </Button>
          </div>
        }
        icon={<Search aria-hidden className="size-6" />}
      />
      <FindMyOrderDialog find={find} />
    </>
  );
}

/** The order didn't load for another reason. */
export function ClientOrderFailed({
  isRetrying,
  onRetry,
}: {
  isRetrying: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation('art');

  return (
    <StateCard
      title={t('orders.page.failed.title')}
      body={t('orders.page.failed.body')}
      className="min-h-0 lg:min-h-0"
      action={
        <Button
          disabled={isRetrying}
          onClick={onRetry}
          className={PRIMARY_BUTTON_CLASS}
        >
          {isRetrying && <Spinner />}
          {t('orders.page.failed.retry')}
        </Button>
      }
    />
  );
}

/** Coral note: when the chat and files of this order are deleted. */
export function ClientPurgeNotice({
  purgeAt,
  finished,
}: {
  purgeAt: string | null;
  /** Completed orders have artwork to save; cancelled or declined ones don't. */
  finished: boolean;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  if (!purgeAt) return null;

  return (
    <p className="flex gap-3 rounded-xl bg-tint-coral px-5 py-4 text-[14px] text-tint-coral-foreground">
      <Clock aria-hidden className="mt-0.5 size-4 shrink-0" />
      {t(finished ? 'orders.purgeNotice' : 'orders.purgeNoticeClosed', {
        date: format.shortDate(purgeAt),
      })}
    </p>
  );
}
