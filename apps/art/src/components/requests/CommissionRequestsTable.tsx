'use client';

import { useTranslation } from '@hatohui/i18n';
import type { CommissionRequestRow as Row } from '@/hooks/useCommissionRequests';
import { useCommissionRequestActions } from '@/hooks/useCommissionRequestActions';
import type { CommissionTableColumn } from '@/constants/commission';
import { CommissionRequestRow } from './CommissionRequestRow';
import { CommissionStatusBadge } from './CommissionStatusBadge';

export function CommissionRequestsTable({
  rows,
  columns,
  onOpen,
  onOpenClient,
  onAccept,
}: {
  rows: Row[];
  columns: readonly CommissionTableColumn[];
  onOpen: (id: string) => void;
  onOpenClient: (clientId: string) => void;
  onAccept: (row: Row) => void;
}) {
  const { t } = useTranslation('art');
  const actions = useCommissionRequestActions();

  return (
    <>
      <ul className="space-y-2 sm:hidden">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => onOpen(row.id)}
              className="flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-xl bg-surface px-4 py-3 text-left shadow-card transition-colors hover:bg-card-hover focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {row.clientName}
                </span>
                <span className="block truncate text-[14px] text-text-2">
                  {row.type} · <span className="nums">{row.price}</span>
                </span>
                <span className="nums block text-[13px] text-text-2">
                  {row.submitted}
                </span>
              </span>
              <CommissionStatusBadge status={row.status} />
            </button>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto rounded-lg border border-border sm:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              {columns.map((column) => (
                <th
                  key={column}
                  className="px-4 py-2.5 text-left font-medium whitespace-nowrap"
                >
                  {column === 'actions' ? (
                    <span className="sr-only">
                      {t('app.requests.columns.actions')}
                    </span>
                  ) : (
                    t(`app.requests.columns.${column}`)
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <CommissionRequestRow
                key={row.id}
                row={row}
                columns={columns}
                onOpen={() => onOpen(row.id)}
                onOpenClient={() => onOpenClient(row.clientId)}
                onAccept={() => onAccept(row)}
                onDecline={() => actions.decline(row.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
