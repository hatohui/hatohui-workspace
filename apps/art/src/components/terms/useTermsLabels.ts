'use client';

import { useTranslation } from '@hatohui/i18n';
import type { RichTextBlockLabels } from '@hatohui/ui';

export function useRichTextLabels(): RichTextBlockLabels {
  const { t } = useTranslation('art');
  return {
    toolbar: t('app.terms.tools.label'),
    heading: t('app.terms.tools.heading'),
    bold: t('app.terms.tools.bold'),
    italic: t('app.terms.tools.italic'),
    bullets: t('app.terms.tools.bullets'),
    numbers: t('app.terms.tools.numbers'),
    link: t('app.terms.tools.link'),
    linkAddress: t('app.terms.tools.linkAddress'),
    linkSave: t('app.terms.tools.linkSave'),
    unlink: t('app.terms.tools.unlink'),
  };
}
