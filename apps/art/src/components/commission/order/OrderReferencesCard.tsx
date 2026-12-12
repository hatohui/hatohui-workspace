'use client';

import { useTranslation } from '@hatohui/i18n';
import { REFERENCE_LINK_LIMIT } from '@/constants/commission';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import { ImageDropzone } from '@/components/shared/ImageDropzone';
import { ImagePreviewGrid } from '@/components/shared/ImagePreviewGrid';
import { CommissionReferenceLinks } from '../CommissionReferenceLinks';
import { OrderCard } from './OrderCard';

export function OrderReferencesCard({
  form,
}: {
  form: ReturnType<typeof useCommissionForm>;
}) {
  const { t } = useTranslation('art');

  return (
    <OrderCard
      title={t('commission.order.references')}
      aside={
        <span className="text-[13px] text-text-2">
          {t('commission.order.referencesNote', {
            count: REFERENCE_LINK_LIMIT,
          })}
        </span>
      }
    >
      <ImagePreviewGrid
        files={form.files}
        onRemove={(index) =>
          form.setFiles(form.files.filter((_, i) => i !== index))
        }
        isLocked={form.isSubmitting}
      />
      <ImageDropzone
        compact={form.files.length > 0}
        disabled={form.isSubmitting}
        hint={t('gallery.upload.dropzone')}
        onFilesSelected={(added) => form.setFiles([...form.files, ...added])}
      />
      <CommissionReferenceLinks
        links={form.state.referenceLinks}
        onChange={(links) => form.update('referenceLinks', links)}
      />
    </OrderCard>
  );
}
