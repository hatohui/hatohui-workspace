import type { JSONContent } from '@tiptap/react';
import type { TermsSectionDto } from '@hatohui/models';
import { isTiptapDocEmpty } from './tiptap';

export interface TermsSection {
  id: string;
  title: string;
  body: JSONContent;
  enabled: boolean;
}

export const TERMS_LIMITS = { sections: 30, title: 80 } as const;
export const TERMS_SAVE_DEBOUNCE_MS = 800;

export function fromDto(sections: TermsSectionDto[]): TermsSection[] {
  return sections.map((section) => ({
    id: section.id,
    title: section.title,
    body: section.body,
    enabled: section.enabled,
  }));
}

export function toDto(sections: TermsSection[]): TermsSectionDto[] {
  return sections.map((section) => ({
    id: section.id,
    title: section.title,
    body: section.body,
    enabled: section.enabled,
  }));
}

export function newSectionId(): string {
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function textDoc(paragraphs: (string | string[])[]): JSONContent {
  return {
    type: 'doc',
    content: paragraphs.map((block) =>
      Array.isArray(block)
        ? {
            type: 'bulletList',
            content: block.map((item) => ({
              type: 'listItem',
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: item }] },
              ],
            })),
          }
        : { type: 'paragraph', content: [{ type: 'text', text: block }] },
    ),
  };
}

/** Lines of plain text; lines starting with "- " become a bulleted list. */
export function parseStarterText(text: string): (string | string[])[] {
  const blocks: (string | string[])[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('- ')) {
      const last = blocks[blocks.length - 1];
      if (Array.isArray(last)) last.push(line.slice(2));
      else blocks.push([line.slice(2)]);
    } else blocks.push(line);
  }
  return blocks;
}

export type TermsProblem = 'title' | 'body';

/** What stops a publish, per section; switched-off sections never block. */
export function sectionProblems(
  sections: TermsSection[],
): Map<string, TermsProblem> {
  const problems = new Map<string, TermsProblem>();
  for (const section of sections) {
    if (!section.enabled) continue;
    if (!section.title.trim()) problems.set(section.id, 'title');
    else if (isTiptapDocEmpty(section.body)) problems.set(section.id, 'body');
  }
  return problems;
}

/** One line of a section's text: a paragraph, heading or list item. */
export function textLines(doc: JSONContent | undefined): string[] {
  const lines: string[] = [];
  const inline = (node: JSONContent): string => {
    if (node.type === 'text') return node.text ?? '';
    if (node.type === 'hardBreak') return ' ';
    return (node.content ?? []).map(inline).join('');
  };
  const walk = (node: JSONContent, bullet: string) => {
    if (node.type === 'paragraph' || node.type === 'heading') {
      const text = inline(node).trim();
      if (text) lines.push(`${bullet}${text}`);
      return;
    }
    const nextBullet =
      node.type === 'listItem' ? (bullet ? bullet : '• ') : bullet;
    for (const child of node.content ?? []) walk(child, nextBullet);
  };
  walk(doc ?? { type: 'doc' }, '');
  return lines;
}

export type LineChange = { kind: 'same' | 'added' | 'removed'; text: string };

/** Line-by-line difference, keeping lines that stayed. */
export function diffLines(before: string[], after: string[]): LineChange[] {
  const rows = before.length;
  const cols = after.length;
  const table: number[][] = Array.from({ length: rows + 1 }, () =>
    new Array<number>(cols + 1).fill(0),
  );
  for (let i = rows - 1; i >= 0; i -= 1) {
    for (let j = cols - 1; j >= 0; j -= 1) {
      table[i][j] =
        before[i] === after[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const out: LineChange[] = [];
  let i = 0;
  let j = 0;
  while (i < rows && j < cols) {
    if (before[i] === after[j]) {
      out.push({ kind: 'same', text: before[i] });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      out.push({ kind: 'removed', text: before[i] });
      i += 1;
    } else {
      out.push({ kind: 'added', text: after[j] });
      j += 1;
    }
  }
  while (i < rows) out.push({ kind: 'removed', text: before[i++] });
  while (j < cols) out.push({ kind: 'added', text: after[j++] });
  return out;
}

export type SectionChange =
  | { kind: 'same'; title: string }
  | { kind: 'added'; title: string; lines: string[] }
  | { kind: 'removed'; title: string }
  | { kind: 'switchedOff'; title: string }
  | { kind: 'switchedOn'; title: string; lines: string[] }
  | { kind: 'edited'; title: string; from: string; lines: LineChange[] };

/** How one version's sections differ from the one before. */
export function compareSections(
  before: TermsSection[],
  after: TermsSection[],
): SectionChange[] {
  const old = new Map(before.map((section) => [section.id, section]));
  const changes: SectionChange[] = [];
  for (const section of after) {
    const prev = old.get(section.id);
    const title = section.title.trim() || prev?.title.trim() || '';
    if (!prev) {
      if (section.enabled) {
        changes.push({ kind: 'added', title, lines: textLines(section.body) });
      }
      continue;
    }
    if (prev.enabled && !section.enabled) {
      changes.push({ kind: 'switchedOff', title });
      continue;
    }
    if (!prev.enabled && section.enabled) {
      changes.push({
        kind: 'switchedOn',
        title,
        lines: textLines(section.body),
      });
      continue;
    }
    if (!section.enabled) continue;
    const lines = diffLines(textLines(prev.body), textLines(section.body));
    const renamed = prev.title.trim() !== section.title.trim();
    if (renamed || lines.some((line) => line.kind !== 'same')) {
      changes.push({ kind: 'edited', title, from: prev.title.trim(), lines });
    } else {
      changes.push({ kind: 'same', title });
    }
  }
  const kept = new Set(after.map((section) => section.id));
  for (const section of before) {
    if (!kept.has(section.id) && section.enabled) {
      changes.push({ kind: 'removed', title: section.title.trim() });
    }
  }
  return changes;
}

/** How many sections a draft changes from the live version. */
export function countEdits(
  live: TermsSection[] | null,
  draft: TermsSection[],
): number {
  if (!live) return 0;
  const order = (sections: TermsSection[]) =>
    sections.map((section) => section.id).join();
  const edits = compareSections(live, draft).filter(
    (change) => change.kind !== 'same',
  ).length;
  return edits === 0 && order(live) !== order(draft) ? 1 : edits;
}
