import type {
  CommissionDto,
  CommissionsDirection,
  CommissionsSort,
  CommissionsView,
} from '@hatohui/models';

export const INBOX_TABS = ['pending', 'accepted', 'declined'] as const;
export type InboxTab = (typeof INBOX_TABS)[number];

export const INBOX_TAB_VIEWS: Record<InboxTab, CommissionsView> = {
  pending: 'requests',
  accepted: 'accepted',
  declined: 'declined',
};

export const INBOX_SORTS = ['firstCome', 'deadline', 'custom'] as const;
export type InboxSort = (typeof INBOX_SORTS)[number];

export const INBOX_SORT_QUERY: Record<
  InboxSort,
  { sort: CommissionsSort; direction: CommissionsDirection }
> = {
  firstCome: { sort: 'createdAt', direction: 'asc' },
  deadline: { sort: 'deadline', direction: 'asc' },
  custom: { sort: 'priority', direction: 'asc' },
};

export const INBOX_LAYOUTS = ['cards', 'table'] as const;
export type InboxLayout = (typeof INBOX_LAYOUTS)[number];

export const INBOX_PAGE_SIZE = 100;
export const INBOX_UNDO_MS = 10_000;
export const INBOX_LAYOUT_STORAGE_KEY = 'art.requests.layout';

const SUMMARY_PARTS = 3;

/// "Full illustration · Full body · 1 character": the type, then the first
/// picked choices and counts from the form.
export function requestSummary(
  commission: CommissionDto,
  typeLabel: string,
): string {
  const parts = [typeLabel];
  for (const answer of commission.answers) {
    if (parts.length >= SUMMARY_PARTS) break;
    if (answer.choices.length > 0) {
      parts.push(answer.choices.map((choice) => choice.label).join(', '));
    } else if (answer.number != null && answer.number > 0) {
      parts.push(`${answer.number} ${answer.label.toLocaleLowerCase()}`);
    }
  }
  return parts.filter(Boolean).join(' · ');
}

/// The client picked a date soon enough to add a rush fee.
export function isRush(commission: CommissionDto): boolean {
  return commission.answers.some(
    (answer) => answer.rushAmount != null && answer.rushAmount > 0,
  );
}

export function firstReference(commission: CommissionDto): string | null {
  return commission.referenceAssets[0] ?? null;
}

/// Short host for a link reference: "pinterest.com"
export function referenceHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/// Moves one id to where another one sits, for drag to reorder.
export function moveId(ids: string[], from: string, to: string): string[] {
  const start = ids.indexOf(from);
  const end = ids.indexOf(to);
  if (start < 0 || end < 0 || start === end) return ids;
  const next = [...ids];
  next.splice(start, 1);
  next.splice(end, 0, from);
  return next;
}

/// The words of a Tiptap document on one line, for previews.
export function plainText(doc: unknown): string {
  const parts: string[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    const { text, content } = node as { text?: unknown; content?: unknown };
    if (typeof text === 'string') parts.push(text);
    if (Array.isArray(content)) {
      for (const child of content) {
        walk(child);
        parts.push(' ');
      }
    }
  };
  walk(doc);
  return parts.join('').replace(/\s+/g, ' ').trim();
}
