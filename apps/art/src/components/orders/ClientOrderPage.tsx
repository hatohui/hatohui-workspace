'use client';

import { useState } from 'react';
import { useTranslation } from '@hatohui/i18n';
import { useToast } from '@hatohui/ui';
import { useCommissionCodeLookup } from '@/hooks/useCommissionLookup';
import { useCommissionProgressByAccessCode } from '@/hooks/useCommissionProgress';
import { useClientAttachmentUpload } from '@/hooks/useAttachmentUpload';
import { ImagePreviewProvider } from '@/components/shared/ImagePreviewProvider';
import {
  canAgreeToQuote,
  clientMoment,
  clientProgress,
} from '@/lib/client-order';
import { ClientMoreRequest } from './ClientMoreRequest';
import { ClientNextSteps } from './ClientNextSteps';
import { ClientOrderAside, ClientOrderSummary } from './ClientOrderOverview';
import { ClientOrderHeader } from './ClientOrderHeader';
import {
  ClientOrderFailed,
  ClientOrderMissing,
  ClientPurgeNotice,
  ClientTiedNotice,
} from './ClientOrderNotices';
import { ClientOrderNow } from './ClientOrderNow';
import { ClientOrderSkeleton } from './ClientOrderSkeleton';
import { ClientQuoteDialog } from './ClientQuoteDialog';
import { OrderTabs } from './OrderTabs';

export function ClientOrderPage({ code }: { code: string }) {
  const lookup = useCommissionCodeLookup(code);
  const progress = useCommissionProgressByAccessCode(code);
  const upload = useClientAttachmentUpload(code);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const { t } = useTranslation('art');
  const toast = useToast();
  const commission = lookup.commission;

  if (lookup.isLoading || (commission && progress.isLoading)) {
    return <ClientOrderSkeleton />;
  }
  if (!commission) {
    return lookup.isMissing || !lookup.hasFailed ? (
      <ClientOrderMissing />
    ) : (
      <ClientOrderFailed
        isRetrying={lookup.isRetrying}
        onRetry={lookup.retry}
      />
    );
  }

  const moment = clientMoment(commission, progress.items);
  const entries = clientProgress(commission);
  const waitingForOk = moment.kind === 'review';
  const overview = { commission, entries, waitingForOk };

  return (
    <ImagePreviewProvider>
      <div className="space-y-6">
        <ClientOrderHeader commission={commission} />
        {commission.isViewersOrder === false && commission.viewerEmail && (
          <ClientTiedNotice viewerEmail={commission.viewerEmail} />
        )}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
          <div className="min-w-0 space-y-4">
            <ClientOrderNow
              commission={commission}
              moment={moment}
              upload={upload}
              approvingId={lookup.approvingId}
              onApprove={lookup.approve}
              onAskChanges={(progressId, input) =>
                lookup.addNote(input, progressId)
              }
              onOpenQuote={() => setQuoteOpen(true)}
            />
            {moment.kind === 'lockIn' && (
              <ClientNextSteps
                canAgree={canAgreeToQuote(commission)}
                hasDeposit={moment.deposit !== null}
                firstStage={moment.firstStage?.label ?? null}
              />
            )}
            <ClientPurgeNotice
              purgeAt={commission.purgeAt}
              finished={commission.status === 'COMPLETED'}
            />
            <ClientOrderSummary {...overview} />
            <div className="pt-2">
              <OrderTabs code={code} commission={commission} lookup={lookup} />
            </div>
            <ClientMoreRequest
              code={code}
              commission={commission}
              className="lg:hidden"
            />
          </div>
          <ClientOrderAside
            {...overview}
            footer={<ClientMoreRequest code={code} commission={commission} />}
          />
        </div>
      </div>
      <ClientQuoteDialog
        commission={commission}
        open={quoteOpen}
        isAgreeing={lookup.isAgreeing}
        onOpenChange={setQuoteOpen}
        onAgree={async () => {
          await lookup.agree();
          setQuoteOpen(false);
          toast.success(t('orders.page.quote.agreed'));
        }}
      />
    </ImagePreviewProvider>
  );
}
