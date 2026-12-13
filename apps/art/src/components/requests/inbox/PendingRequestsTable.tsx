'use client';

import Link from 'next/link';
import { useTranslation } from '@hatohui/i18n';
import { cn } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import type { RequestFacts } from '@/hooks/useRequestFacts';
import { RequestDecision } from './RequestDecision';
import { RequestReference } from './RequestReference';
import { RushPill } from './PendingRequestCard';

const COLUMNS = [
  'client',
  'reference',
  'idea',
  'deadline',
  'price',
  'actions',
] as const;

export function PendingRequestsTable({
  rows,
  isBusy,
  onAccept,
  onDecline,
}: {
  rows: RequestFacts[];
  isBusy: (id: string) => boolean;
  onAccept: (row: RequestFacts) => void;
  onDecline: (row: RequestFacts) => void;
}) {
  const { t } = useTranslation('art');

  return (
    <div className={cn(CARD_CLASS, 'overflow-x-auto')}>
      <table className="w-full text-[15px]">
        <thead>
          <tr className="border-b border-edge text-left text-[13px] text-text-2">
            {COLUMNS.map((column) => (
              <th
                key={column}
                scope="col"
                className={cn(
                  'px-4 py-3 font-medium whitespace-nowrap first:pl-5 last:pr-5',
                  column === 'price' && 'text-right',
                )}
              >
                {column === 'actions' ? (
                  <span className="sr-only">
                    {t('app.inbox.columns.actions')}
                  </span>
                ) : (
                  t(`app.inbox.columns.${column}`)
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className="border-b border-edge align-middle transition-colors last:border-0 hover:bg-card-hover"
            >
              <td className="max-w-56 py-3 pr-4 pl-5">
                <div className="flex items-center gap-2">
                  <Link
                    href={row.href}
                    className="truncate font-semibold hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {row.name}
                  </Link>
                  {row.rush && <RushPill />}
                </div>
                <p className="nums truncate text-[13px] text-text-2">
                  {row.contact} · {row.sentAgo}
                </p>
              </td>
              <td className="px-4 py-3">
                <RequestReference
                  url={row.reference}
                  className="size-12"
                  showHost={false}
                />
              </td>
              <td className="max-w-80 px-4 py-3">
                <p className="truncate font-medium">{row.summary}</p>
                <p className="truncate text-[14px] text-text-2">{row.idea}</p>
              </td>
              <td
                className={cn(
                  'nums px-4 py-3 whitespace-nowrap',
                  row.isUrgent ? 'text-accent-foreground' : 'text-text-2',
                )}
              >
                {row.deadline}
              </td>
              <td className="nums px-4 py-3 text-right font-semibold whitespace-nowrap">
                {row.price}
              </td>
              <td className="py-3 pr-5 pl-4">
                <RequestDecision
                  name={row.name}
                  compact
                  disabled={isBusy(row.id)}
                  onAccept={() => onAccept(row)}
                  onDecline={() => onDecline(row)}
                  className="justify-end"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
