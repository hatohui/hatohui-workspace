'use client';

import type { CommissionOpeningDto } from '@hatohui/models';
import { useCommissionOrder } from '@/hooks/useCommissionOrder';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { ImageViewer } from '@/components/shared/ImageViewer';
import { OrderClearDialog } from './order/OrderClearDialog';
import { OrderDesktopLayout } from './order/desktop/OrderDesktopLayout';
import { OrderPhoneLayout } from './OrderPhoneLayout';
import { OrderSent } from './sent/OrderSent';

export function CommissionForm({
  artistId,
  opening,
}: {
  artistId: string;
  opening: CommissionOpeningDto | undefined;
}) {
  const isDesktop = useIsDesktop();
  const order = useCommissionOrder(artistId, isDesktop === true);
  const { form, examples } = order;

  if (isDesktop === null) return null;
  if (form.isSubmitted) return <OrderSent order={order} />;

  return (
    <>
      {isDesktop ? (
        <OrderDesktopLayout order={order} />
      ) : (
        <OrderPhoneLayout order={order} opening={opening} />
      )}
      <OrderClearDialog
        open={order.isClearOpen}
        onOpenChange={order.setIsClearOpen}
        onConfirm={order.clear}
      />
      <ImageViewer
        src={examples.viewer.src}
        alt={examples.title}
        caption={examples.viewer.caption}
        originalUrl={examples.viewer.originalUrl}
        onPrevious={examples.viewer.previous ?? undefined}
        onNext={examples.viewer.next ?? undefined}
        onClose={examples.viewer.close}
      />
    </>
  );
}
