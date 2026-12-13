'use client';

import { useMemo, useState } from 'react';
import { useMyOrderForms } from '@hatohui/models';
import { useAuth } from '@hatohui/libs';
import { useCommissionPricingEstimate } from './useCommissionPricingEstimate';

/** Null is the default form every type without its own form uses. */
export type FormScope = string | null;

/** Which order form the artist is editing: one per type, plus the default. */
export function useOrderFormScopes() {
  const { user } = useAuth();
  const artistId = user?.id;
  const catalog = useCommissionPricingEstimate(
    artistId,
    undefined,
    undefined,
    [],
  );
  const summariesQuery = useMyOrderForms({
    query: { enabled: !!artistId },
  });
  const summaries = useMemo(
    () => summariesQuery.data?.data ?? [],
    [summariesQuery.data],
  );
  const types = catalog.types;

  const hasOwnForm = (scope: FormScope) =>
    scope === null ||
    summaries.some((summary) => summary.commissionTypeId === scope);

  const [picked, setPicked] = useState<FormScope | undefined>(undefined);
  const firstScope = useMemo<FormScope>(() => {
    const withForm = types.find((type) =>
      summaries.some((summary) => summary.commissionTypeId === type.id),
    );
    return withForm?.id ?? types[0]?.id ?? null;
  }, [types, summaries]);
  // A type deleted elsewhere falls back to the first form.
  const pickedExists =
    picked === null || types.some((type) => type.id === picked);
  const scope = picked !== undefined && pickedExists ? picked : firstScope;

  const usesDefault = types.some((type) => !hasOwnForm(type.id));
  const summary = summaries.find((item) => item.commissionTypeId === scope);

  return {
    artistId,
    catalog,
    types,
    scope,
    setScope: setPicked,
    hasOwnForm,
    /** The default form shows as its own chip while some type still uses it. */
    showDefault: types.length === 0 || usesDefault || scope === null,
    summary,
    isLoading: !artistId || catalog.isLoading || summariesQuery.isPending,
    isError: summariesQuery.isError,
    retry: () => summariesQuery.refetch(),
    refetchSummaries: () => summariesQuery.refetch(),
  };
}
