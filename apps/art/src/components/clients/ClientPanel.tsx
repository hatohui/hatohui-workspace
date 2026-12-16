'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  Button,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Skeleton,
} from '@hatohui/ui';
import { useClientPanel } from '@/hooks/useClientPanel';
import { ClientAccountCard } from './ClientAccountCard';
import { ClientCommissionList } from './ClientCommissionList';
import { AddOrderDialog } from '@/components/shared/AddOrderDialog';
import { ArtistMoreRequests } from '@/components/shared/ArtistMoreRequests';
import { OUTLINE_BUTTON_CLASS } from '@/constants/ui';

export function ClientPanel({
  clientId,
  onClose,
}: {
  clientId: string | null;
  onClose: () => void;
}) {
  const { t } = useTranslation('art');
  const { client } = useClientPanel(clientId);
  const [adding, setAdding] = useState(false);

  return (
    <Sheet open={clientId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent closeLabel={t('app.requests.panel.close')}>
        <SheetHeader>
          <SheetTitle>{client?.name ?? t('app.clients.title')}</SheetTitle>
          <SheetDescription>{client?.email ?? ''}</SheetDescription>
        </SheetHeader>

        {client ? (
          <SheetBody>
            {clientId && (
              <ArtistMoreRequests
                source={{ kind: 'client', id: clientId }}
                client={{ name: client.name, email: client.email }}
              />
            )}
            <ClientAccountCard account={client.account} />
            <section className="space-y-1">
              <h3 className="text-sm font-medium">
                {t('app.clients.contact')}
              </h3>
              <p className="text-sm text-muted-foreground">{client.contact}</p>
            </section>
            <ClientCommissionList commissions={client.commissions} />
            <Button
              type="button"
              variant="outline"
              onClick={() => setAdding(true)}
              className={OUTLINE_BUTTON_CLASS}
            >
              <Plus aria-hidden className="size-4" />
              {t('addOrder.open')}
            </Button>
            <AddOrderDialog
              client={{ name: client.name, email: client.email }}
              open={adding}
              onOpenChange={setAdding}
            />
          </SheetBody>
        ) : (
          <div className="space-y-4 p-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
