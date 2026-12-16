'use client';

import { useState } from 'react';
import { CircleAlert, RotateCcw } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useAuth } from '@hatohui/libs';
import { Button, Skeleton, cn } from '@hatohui/ui';
import { useMyTerms, useMyTermsScopes } from '@hatohui/models';
import { CARD_CLASS, OUTLINE_BUTTON_CLASS } from '@/constants/ui';
import { useCommissionPricingEstimate } from '@/hooks/useCommissionPricingEstimate';
import { fromDto } from '@/lib/terms';
import { TermsScopePicker, type TermsScopeOption } from './TermsScopePicker';
import { TermsWorkspaceView } from './TermsWorkspaceView';

function TermsLoading() {
  return (
    <div
      aria-busy
      className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]"
    >
      <div className="space-y-4">
        {[0, 1, 2].map((key) => (
          <div key={key} className={cn(CARD_CLASS, 'space-y-3 p-5')}>
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}

/** The artist's terms: one set for all types, and any type's own. */
export function TermsScreen() {
  const { t } = useTranslation('art');
  const { user } = useAuth();
  const artistId = user?.id;
  const [scope, setScope] = useState<string | null>(null);
  const catalog = useCommissionPricingEstimate(
    artistId,
    undefined,
    undefined,
    [],
  );
  const scopes = useMyTermsScopes({ query: { enabled: !!artistId } });
  const params = scope ? { commissionTypeId: scope } : {};
  const editor = useMyTerms(params, {
    query: { enabled: !!artistId, staleTime: Infinity, gcTime: 0 },
  });
  const allTypes = useMyTerms(
    {},
    { query: { enabled: !!artistId && scope !== null } },
  );

  const rows = scopes.data?.data ?? [];
  const detail = (id: string | null) => {
    const row = rows.find((item) => item.commissionTypeId === id);
    if (id === null) {
      if (row?.liveNumber) {
        return t('app.terms.scope.live', { number: row.liveNumber });
      }
      return row?.hasDraft
        ? t('app.terms.scope.notPublished')
        : t('app.terms.scope.none');
    }
    if (!row) return t('app.terms.scope.usesAll');
    return row.liveNumber
      ? t('app.terms.scope.own', { number: row.liveNumber })
      : t('app.terms.scope.ownNotPublished');
  };
  const options: TermsScopeOption[] = [
    { id: null, label: t('app.terms.allTypes'), detail: detail(null) },
    ...catalog.types.map((type) => ({
      id: type.id,
      label: type.label,
      detail: detail(type.id),
    })),
  ];
  const picker =
    catalog.types.length > 0 ? (
      <TermsScopePicker options={options} value={scope} onChange={setScope} />
    ) : null;

  const typeName =
    catalog.types.find((type) => type.id === scope)?.label ?? null;
  const fallbackDto =
    allTypes.data?.data.draft?.sections ?? allTypes.data?.data.live?.sections;

  if (!artistId || editor.isPending || (scope !== null && allTypes.isPending)) {
    return (
      <div className="space-y-6">
        <h1 className="font-serif text-[32px] leading-tight sm:text-[38px]">
          {t('app.terms.title')}
        </h1>
        <TermsLoading />
      </div>
    );
  }

  if (editor.isError) {
    return (
      <div className="space-y-6">
        <h1 className="font-serif text-[32px] leading-tight sm:text-[38px]">
          {t('app.terms.title')}
        </h1>
        <section
          className={cn(
            CARD_CLASS,
            'flex flex-col items-center gap-3 px-6 py-10 text-center',
          )}
        >
          <CircleAlert aria-hidden className="size-6 text-primary" />
          <h2 className="text-[17px] font-semibold">
            {t('app.terms.loadError')}
          </h2>
          <Button
            type="button"
            variant="outline"
            onClick={() => void editor.refetch()}
            className={OUTLINE_BUTTON_CLASS}
          >
            <RotateCcw aria-hidden className="size-4" />
            {t('app.terms.tryAgain')}
          </Button>
        </section>
      </div>
    );
  }

  return (
    <TermsWorkspaceView
      key={scope ?? 'all'}
      scope={scope}
      initial={editor.data.data}
      picker={picker}
      typeName={typeName}
      fallback={fallbackDto ? fromDto(fallbackDto) : null}
    />
  );
}
