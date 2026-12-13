'use client';

import { RotateCcw } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { useCommissionSettings } from '@hatohui/models';
import { Button } from '@hatohui/ui';
import { OUTLINE_BUTTON_CLASS, QUIET_BUTTON_CLASS } from '@/constants/ui';
import { useRequestFacts, type RequestFacts } from '@/hooks/useRequestFacts';
import { useRequestsInbox } from '@/hooks/useRequestsInbox';
import { useUndoBar } from '@/hooks/useUndoBar';
import { useInboxLayout } from '@/hooks/useInboxLayout';
import { INBOX_SORTS } from '@/lib/requests-inbox';
import { InboxHeader } from './InboxHeader';
import { InboxRow, StatusPill } from './InboxRow';
import {
  InboxEmpty,
  InboxError,
  InboxLoading,
  InboxSearchEmpty,
} from './InboxStates';
import { InboxTabs } from './InboxTabs';
import { InboxToolbar } from './InboxToolbar';
import { PendingRequestCard } from './PendingRequestCard';
import { PendingRequestsTable } from './PendingRequestsTable';
import { SortablePendingList } from './SortablePendingList';
import { UndoBar } from './UndoBar';

const HAND_SORTS = INBOX_SORTS;
const LIST_SORTS = INBOX_SORTS.filter((sort) => sort !== 'custom');

export function RequestsInbox() {
  const { t } = useTranslation('art');
  const inbox = useRequestsInbox();
  const toFacts = useRequestFacts();
  const undoBar = useUndoBar();
  const settings = useCommissionSettings();
  const [layout, setLayout] = useInboxLayout();
  const declineEmailOn = settings.data?.data.declineEmail ?? false;

  const rows = inbox.items.map(toFacts);

  const failed = () =>
    undoBar.show({
      message: t('app.inbox.undo.failed'),
      detail: t('app.inbox.error.body'),
    });

  const decide = async (
    row: RequestFacts,
    status: 'ACCEPTED' | 'DECLINED' | 'PENDING',
  ) => {
    try {
      await inbox.setStatus(row.id, status);
    } catch {
      failed();
      return;
    }
    if (status === 'PENDING') {
      undoBar.show({
        message: t('app.inbox.undo.restored', { name: row.name }),
      });
      return;
    }
    undoBar.show({
      message:
        status === 'ACCEPTED'
          ? t('app.inbox.undo.accepted', { name: row.name })
          : t('app.inbox.undo.declined', { name: row.name }),
      detail:
        status === 'DECLINED' && declineEmailOn
          ? t('app.inbox.undo.declinedEmail')
          : undefined,
      onUndo: async () => {
        try {
          await inbox.setStatus(row.id, 'PENDING');
        } catch {
          failed();
        }
      },
    });
  };

  const accept = (row: RequestFacts) => void decide(row, 'ACCEPTED');
  const decline = (row: RequestFacts) => void decide(row, 'DECLINED');
  const restore = (row: RequestFacts) => void decide(row, 'PENDING');

  const move = (from: string, to: string) => {
    inbox.move(from, to).catch(() =>
      undoBar.show({
        message: t('app.inbox.drag.failed'),
        detail: t('app.inbox.error.body'),
      }),
    );
  };

  const body = () => {
    if (inbox.isLoading) return <InboxLoading />;
    if (inbox.isError) {
      return <InboxError onRetry={inbox.retry} isRetrying={inbox.isRetrying} />;
    }
    if (rows.length === 0) {
      return inbox.searched ? (
        <InboxSearchEmpty
          query={inbox.searched}
          onClear={() => inbox.setQuery('')}
        />
      ) : (
        <InboxEmpty tab={inbox.tab} />
      );
    }

    if (inbox.tab === 'pending') {
      if (inbox.sort === 'custom') {
        return (
          <SortablePendingList
            rows={rows}
            isBusy={inbox.isBusy}
            onMove={move}
            onAccept={accept}
            onDecline={decline}
          />
        );
      }
      return (
        <>
          {layout === 'table' && (
            <div className="hidden lg:block">
              <PendingRequestsTable
                rows={rows}
                isBusy={inbox.isBusy}
                onAccept={accept}
                onDecline={decline}
              />
            </div>
          )}
          <ul
            className={layout === 'table' ? 'space-y-3 lg:hidden' : 'space-y-3'}
          >
            {rows.map((row) => (
              <li key={row.id}>
                <PendingRequestCard
                  facts={row}
                  disabled={inbox.isBusy(row.id)}
                  onAccept={() => accept(row)}
                  onDecline={() => decline(row)}
                />
              </li>
            ))}
          </ul>
        </>
      );
    }

    if (inbox.tab === 'accepted') {
      return (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li key={row.id}>
              <InboxRow
                facts={row}
                status={
                  <AcceptedStatus
                    name={row.name}
                    quoteSentOn={row.quoteSentOn}
                    quoteDraft={row.quoteDraft}
                    changedAgo={row.changedAgo}
                  />
                }
              />
            </li>
          ))}
        </ul>
      );
    }

    return (
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.id}>
            <InboxRow
              facts={row}
              status={
                <p className="nums text-[14px] text-text-2">
                  {row.declineEmailSent
                    ? t('app.inbox.declined.emailSent', {
                        ago: row.changedAgo,
                      })
                    : t('app.inbox.declined.declinedAgo', {
                        ago: row.changedAgo,
                      })}
                </p>
              }
              action={
                <Button
                  variant="ghost"
                  className={QUIET_BUTTON_CLASS}
                  disabled={inbox.isBusy(row.id)}
                  onClick={() => restore(row)}
                  aria-label={t('app.inbox.card.restoreName', {
                    name: row.name,
                  })}
                >
                  <RotateCcw aria-hidden />
                  {t('app.inbox.card.restore')}
                </Button>
              }
            />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="space-y-5 pb-24">
      <InboxHeader />
      <InboxTabs
        tab={inbox.tab}
        counts={inbox.counts}
        onChange={inbox.setTab}
      />
      <InboxToolbar
        query={inbox.query}
        onQueryChange={inbox.setQuery}
        sort={inbox.sort}
        onSortChange={inbox.setSort}
        sorts={inbox.tab === 'pending' ? HAND_SORTS : LIST_SORTS}
        layout={
          inbox.tab === 'pending' && inbox.sort !== 'custom' ? layout : null
        }
        onLayoutChange={setLayout}
      />
      {body()}
      {inbox.hasMore && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            className={OUTLINE_BUTTON_CLASS}
            onClick={() => inbox.setPage(inbox.page + 1)}
          >
            {t('app.inbox.more')}
          </Button>
        </div>
      )}
      <UndoBar bar={undoBar} />
    </div>
  );
}

function AcceptedStatus({
  name,
  quoteSentOn,
  quoteDraft,
  changedAgo,
}: {
  name: string;
  quoteSentOn: string | null;
  quoteDraft: RequestFacts['quoteDraft'];
  changedAgo: string;
}) {
  const { t } = useTranslation('art');
  if (quoteSentOn) {
    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:justify-end">
        <StatusPill>{t('app.inbox.accepted.waiting', { name })}</StatusPill>
        <span className="nums text-[13px] text-text-2">
          {t('app.inbox.accepted.quoteSentOn', { date: quoteSentOn })}
        </span>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:justify-end">
      {quoteDraft === 'DRAFTING' ? (
        <StatusPill>{t('app.inbox.accepted.drafting')}</StatusPill>
      ) : (
        <StatusPill tone="coral">
          {t(
            quoteDraft === 'READY'
              ? 'app.inbox.accepted.quoteReady'
              : 'app.inbox.accepted.needsQuote',
          )}
        </StatusPill>
      )}
      <span className="nums text-[13px] text-text-2">
        {t('app.inbox.accepted.acceptedAgo', { ago: changedAgo })}
      </span>
    </div>
  );
}
