'use client';

import { useState } from 'react';
import { Layers } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@hatohui/i18n';
import {
  getClientMoreRequestsQueryKey,
  getOrderMoreRequestsQueryKey,
  useClientMoreRequests,
  useMarkMoreRequestHandled,
  useOrderMoreRequests,
  type ArtistMoreRequestDto,
} from '@hatohui/models';
import { Button, cn, useToast } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import { AddOrderDialog, type AddOrderClient } from './AddOrderDialog';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';

type Source = { kind: 'order'; id: string } | { kind: 'client'; id: string };

/** Open "more pieces" requests the artist hasn't handled yet. */
export function ArtistMoreRequests({
  source,
  client,
  className,
}: {
  source: Source;
  client: AddOrderClient;
  className?: string;
}) {
  const clientName = client.name;
  const [adding, setAdding] = useState<ArtistMoreRequestDto | null>(null);
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const toast = useToast();
  const queryClient = useQueryClient();
  const forOrder = useOrderMoreRequests(source.id, {
    query: { enabled: source.kind === 'order' },
  });
  const forClient = useClientMoreRequests(source.id, {
    query: { enabled: source.kind === 'client' },
  });
  const query = source.kind === 'order' ? forOrder : forClient;
  const markHandled = useMarkMoreRequestHandled();

  const open = (query.data?.data ?? []).filter(
    (request) => request.handledAt === null,
  );
  if (open.length === 0) return null;

  const handle = async (request: ArtistMoreRequestDto, quiet = false) => {
    try {
      await markHandled.mutateAsync({ id: request.id });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: getOrderMoreRequestsQueryKey(request.commissionId),
        }),
        source.kind === 'client' &&
          queryClient.invalidateQueries({
            queryKey: getClientMoreRequestsQueryKey(source.id),
          }),
      ]);
      if (!quiet) toast.success(t('moreRequest.artist.handled'));
    } catch {
      toast.error(t('moreRequest.artist.handleFailed'));
    }
  };

  return (
    <section
      aria-label={t('moreRequest.artist.title', { name: clientName })}
      className={cn(CARD_CLASS, 'space-y-4 p-5 sm:px-6', className)}
    >
      {open.map((request) => (
        <div key={request.id} className="flex gap-3">
          <Layers
            aria-hidden
            className="mt-0.5 size-5 shrink-0 text-accent-foreground"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <h2 className="text-[15px] font-semibold">
                {t('moreRequest.artist.title', { name: clientName })}
              </h2>
              <p className="nums text-[13px] text-text-2">
                {source.kind === 'client'
                  ? t('moreRequest.artist.askedOn', {
                      date: format.shortDate(request.createdAt),
                      code: request.publicCode,
                    })
                  : t('moreRequest.artist.asked', {
                      date: format.shortDate(request.createdAt),
                    })}
              </p>
            </div>
            {request.message && (
              <p className="text-[15px] break-words whitespace-pre-line">
                {request.message}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className={PRIMARY_BUTTON_CLASS}
                onClick={() => setAdding(request)}
              >
                {t('addOrder.open')}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={
                  markHandled.isPending &&
                  markHandled.variables?.id === request.id
                }
                className={OUTLINE_BUTTON_CLASS}
                onClick={() => void handle(request)}
              >
                {t('moreRequest.artist.markHandled')}
              </Button>
            </div>
          </div>
        </div>
      ))}
      <AddOrderDialog
        client={client}
        open={adding !== null}
        onOpenChange={(next) => !next && setAdding(null)}
        onAdded={() => {
          if (adding) void handle(adding, true);
        }}
      />
    </section>
  );
}
