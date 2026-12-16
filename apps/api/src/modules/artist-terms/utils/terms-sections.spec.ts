import { BadRequestException } from '@nestjs/common';
import {
  checkDraft,
  publishProblems,
  readSections,
  sameSections,
  type TermsSection,
} from '@/modules/artist-terms/utils/terms-sections';

const doc = (text: string) => ({
  type: 'doc',
  content: text
    ? [{ type: 'paragraph', content: [{ type: 'text', text }] }]
    : [],
});

const section = (patch: Partial<TermsSection> = {}): TermsSection => ({
  id: 'payment',
  title: 'Payment',
  body: doc('Half up front.'),
  enabled: true,
  ...patch,
});

describe('terms sections', () => {
  it('lets a draft publish when every section that is on has words', () => {
    expect(
      publishProblems([
        section(),
        section({ id: 'rush', title: '', body: doc(''), enabled: false }),
      ]),
    ).toEqual([]);
  });

  it('asks for words in an empty section that is on', () => {
    expect(publishProblems([section({ body: doc('  ') })])).toEqual([
      'Write something in "Payment", or switch it off',
    ]);
  });

  it('needs at least one section on', () => {
    expect(publishProblems([section({ enabled: false })])).toEqual([
      'Turn on at least one section',
    ]);
  });

  it('refuses two sections with one id', () => {
    expect(() => checkDraft([section(), section()])).toThrow(
      BadRequestException,
    );
  });

  it('refuses a body that is not a document', () => {
    expect(() =>
      checkDraft([section({ body: { type: 'paragraph' } })]),
    ).toThrow(BadRequestException);
  });

  it('reads stored sections and drops broken rows', () => {
    expect(readSections([section(), { title: 'No id' }, 'x'])).toEqual([
      section(),
    ]);
  });

  it('compares sections in order', () => {
    const a = [section(), section({ id: 'refunds', title: 'Refunds' })];
    expect(sameSections(a, [...a])).toBe(true);
    expect(sameSections(a, [...a].reverse())).toBe(false);
  });
});
