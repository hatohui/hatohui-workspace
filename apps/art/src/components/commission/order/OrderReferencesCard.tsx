'use client';

import { useTranslation } from '@hatohui/i18n';
import { REFERENCE_LINK_LIMIT } from '@/constants/commission';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import { useOrderFieldLabel } from '@/hooks/useOrderFieldText';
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
  const fieldLabel = useOrderFieldLabel();
  const field = form.layout.references;
  const maxFiles = field?.config.maxFiles ?? null;
  const isFull = maxFiles !== null && form.files.length >= maxFiles;

  return (
    <OrderCard
      title={fieldLabel(field, t('commission.order.references'))}
      aside={
        <span className="nums text-[13px] text-text-2">
          {maxFiles !== null
            ? t('commission.order.referencesLimits', {
                images: maxFiles,
                links: REFERENCE_LINK_LIMIT,
              })
            : t('commission.order.referencesNote', {
                count: REFERENCE_LINK_LIMIT,
              })}
        </span>
      }
    >
      {field?.help && <p className="text-[13px] text-text-2">{field.help}</p>}
      <ImagePreviewGrid
        files={form.files}
        onRemove={(index) =>
          form.setFiles(form.files.filter((_, i) => i !== index))
        }
        isLocked={form.isSubmitting}
      />
      {!isFull && (
        <ImageDropzone
          compact={form.files.length > 0}
          disabled={form.isSubmitting}
          hint={t('gallery.upload.dropzone')}
          onFilesSelected={(added) =>
            form.setFiles(
              [...form.files, ...added].slice(0, maxFiles ?? undefined),
            )
          }
        />
      )}
      <CommissionReferenceLinks
        links={form.state.referenceLinks}
        onChange={(links) => form.update('referenceLinks', links)}
      />
    </OrderCard>
  );
}
