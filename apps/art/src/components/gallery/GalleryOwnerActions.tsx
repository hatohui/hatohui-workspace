'use client';

import { CheckSquare, Upload } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';

export function GalleryOwnerActions({
  canSelect,
  isSelecting,
  onSelect,
  onUpload,
}: {
  canSelect: boolean;
  isSelecting: boolean;
  onSelect: () => void;
  onUpload: () => void;
}) {
  const { t } = useTranslation('art');

  return (
    <div className="flex gap-2">
      {canSelect && !isSelecting && (
        <Button
          type="button"
          variant="outline"
          className={OUTLINE_BUTTON_CLASS}
          onClick={onSelect}
        >
          <CheckSquare />
          {t('gallery.selection.start')}
        </Button>
      )}
      <Button type="button" className={PRIMARY_BUTTON_CLASS} onClick={onUpload}>
        <Upload />
        {t('gallery.upload.cta')}
      </Button>
    </div>
  );
}
