'use client';

import { useTranslation } from '@hatohui/i18n';
import { Button, Skeleton, cn } from '@hatohui/ui';
import { CARD_CLASS, OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { useCommissionArtSettings } from '@/hooks/useCommissionArtSettings';
import { CommissionArtSettingsForm } from './CommissionArtSettingsForm';

function CardSkeleton({
  rows,
  className,
}: {
  rows: number;
  className: string;
}) {
  return (
    <div className={cn(CARD_CLASS, 'space-y-5 p-5 sm:p-6', className)}>
      <Skeleton className="h-5 w-32" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-11 w-32" />
        </div>
      ))}
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div
      aria-hidden
      className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6"
    >
      <div className="contents lg:flex lg:flex-col lg:gap-6">
        <CardSkeleton rows={3} className="order-1" />
        <CardSkeleton rows={2} className="order-3" />
      </div>
      <div className="contents lg:flex lg:flex-col lg:gap-6">
        <CardSkeleton rows={3} className="order-2" />
        <Skeleton className="order-4 h-11 w-full lg:ml-auto lg:w-40" />
      </div>
    </div>
  );
}

export function CommissionArtSettingsSection() {
  const { t } = useTranslation('art');
  const { settings, isLoading, isError, retry, save } =
    useCommissionArtSettings();

  if (isLoading) {
    return (
      <>
        <span className="sr-only" role="status">
          {t('app.commissionSettings.loading')}
        </span>
        <SettingsSkeleton />
      </>
    );
  }
  if (isError || !settings) {
    return (
      <div
        role="alert"
        className={cn(CARD_CLASS, 'space-y-4 p-6 text-center sm:p-8')}
      >
        <p className="text-[15px]">{t('app.commissionSettings.loadError')}</p>
        <Button
          variant="outline"
          className={OUTLINE_BUTTON_CLASS}
          onClick={retry}
        >
          {t('app.commissionSettings.tryAgain')}
        </Button>
      </div>
    );
  }
  return (
    <CommissionArtSettingsForm
      initial={settings}
      onSave={(dto) => save({ data: dto })}
    />
  );
}
