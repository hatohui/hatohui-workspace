'use client';

import { useTranslation } from '@hatohui/i18n';
import { MoreRequestNote } from '@/components/shared/MoreRequestNote';
import type { useCommissionForm } from '@/hooks/useCommissionForm';

/** Shown once the client has as many requests waiting as the artist allows. */
export function OrderMoreNote({
  form,
  className,
}: {
  form: ReturnType<typeof useCommissionForm>;
  className?: string;
}) {
  const { t } = useTranslation('art');
  const { more } = form;
  if (!more.atLimit) return null;

  return (
    <MoreRequestNote
      title={
        more.waiting > 0
          ? t('moreRequest.formTitle', { count: more.waiting })
          : t('moreRequest.formTitleUnknown')
      }
      sent={more.sent}
      onSend={more.send}
      headingRef={more.headingRef}
      className={className}
    />
  );
}
