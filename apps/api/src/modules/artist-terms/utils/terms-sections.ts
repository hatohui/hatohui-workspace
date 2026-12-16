import { BadRequestException } from '@nestjs/common';
import { TERMS_LIMITS } from '@/modules/artist-terms/artist-terms.constants';

export interface TermsSection {
  id: string;
  title: string;
  body: Record<string, unknown>;
  enabled: boolean;
}

interface RichNode {
  type?: unknown;
  text?: unknown;
  content?: unknown;
}

function hasText(node: RichNode): boolean {
  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text.trim().length > 0;
  }
  return Array.isArray(node.content)
    ? (node.content as RichNode[]).some(hasText)
    : false;
}

/** A section body is a rich text document of a sane size. */
export function checkBody(body: unknown): body is Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return false;
  }
  if ((body as RichNode).type !== 'doc') return false;
  return JSON.stringify(body).length <= TERMS_LIMITS.bodyBytes;
}

export function bodyHasText(body: Record<string, unknown>): boolean {
  return hasText(body);
}

/** Reads stored sections, dropping anything malformed. */
export function readSections(value: unknown): TermsSection[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown): TermsSection[] => {
    if (typeof item !== 'object' || item === null) return [];
    const row = item as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.title !== 'string') return [];
    return [
      {
        id: row.id,
        title: row.title,
        body: checkBody(row.body) ? row.body : { type: 'doc', content: [] },
        enabled: row.enabled !== false,
      },
    ];
  });
}

/** Checks a draft before saving: ids unique, bodies are documents. */
export function checkDraft(sections: TermsSection[]): void {
  const ids = new Set<string>();
  for (const section of sections) {
    if (ids.has(section.id)) {
      throw new BadRequestException('Two sections share the same id');
    }
    ids.add(section.id);
    if (!checkBody(section.body)) {
      throw new BadRequestException(
        `The text of "${section.title || 'a section'}" is too long or not rich text`,
      );
    }
  }
}

/** What stops a publish: an empty title or body on a section that is on. */
export function publishProblems(sections: TermsSection[]): string[] {
  const enabled = sections.filter((section) => section.enabled);
  if (enabled.length === 0) return ['Turn on at least one section'];
  return enabled.flatMap((section) => {
    if (!section.title.trim()) return ['Give every section that is on a title'];
    if (!bodyHasText(section.body)) {
      return [`Write something in "${section.title.trim()}", or switch it off`];
    }
    return [];
  });
}

export function sameSections(a: TermsSection[], b: TermsSection[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
