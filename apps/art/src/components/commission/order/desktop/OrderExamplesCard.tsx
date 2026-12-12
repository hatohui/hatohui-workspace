'use client';

import { CARD_CLASS } from '@/constants/ui';
import type { useCommissionExampleGallery } from '@/hooks/useCommissionExampleGallery';
import { OrderExamples } from '../OrderExamples';

export function OrderExamplesCard({
  gallery,
}: {
  gallery: ReturnType<typeof useCommissionExampleGallery>;
}) {
  return (
    <aside className="sticky top-24 max-h-[calc(100vh-14rem)] self-start overflow-y-auto rounded-xl">
      <div className={`${CARD_CLASS} p-5`}>
        <OrderExamples gallery={gallery} />
      </div>
    </aside>
  );
}
