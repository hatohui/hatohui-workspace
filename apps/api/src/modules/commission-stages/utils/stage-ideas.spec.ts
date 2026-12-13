import { cleanStageIdeas } from '@/modules/commission-stages/utils/stage-ideas';

const stages = [
  { key: 'sketch', label: 'Sketch', description: null, days: 3, active: true },
  {
    key: 'line-art',
    label: 'Line art',
    description: null,
    days: 4,
    active: true,
  },
];

describe('cleanStageIdeas', () => {
  it('keeps at most three new ideas with fresh keys', () => {
    const ideas = cleanStageIdeas(
      [
        { label: 'Colour check', reason: 'r', afterKey: 'line-art', days: 1.4 },
        { label: 'Sketch', reason: 'repeats a stage', afterKey: 'sketch' },
        { label: 'Line Art!', reason: 'r', afterKey: 'nope' },
        { label: 'Thumbnails', reason: 'r', afterKey: '' },
        { label: 'Delivery', reason: 'r', afterKey: 'sketch' },
        { label: 'Extra', reason: 'r', afterKey: 'sketch' },
      ],
      stages,
    );
    expect(ideas.map((idea) => idea.label)).toEqual([
      'Colour check',
      'Line Art!',
      'Thumbnails',
    ]);
    expect(ideas[0]).toMatchObject({
      key: 'colour-check',
      days: 1,
      afterKey: 'line-art',
      status: 'PENDING',
    });
    expect(ideas[1]).toMatchObject({ key: 'line-art-2', afterKey: 'line-art' });
    expect(ideas[2].afterKey).toBeNull();
  });

  it('drops ideas without a label or reason, and odd shapes', () => {
    expect(cleanStageIdeas('nope', stages)).toEqual([]);
    expect(cleanStageIdeas([{ label: 'A' }, { reason: 'b' }], stages)).toEqual(
      [],
    );
  });

  it('never uses the delivery key', () => {
    const [idea] = cleanStageIdeas(
      [{ label: 'Delivery prep', reason: 'r', afterKey: 'sketch' }],
      [],
    );
    expect(idea.key).toBe('delivery-prep');
    const [other] = cleanStageIdeas(
      [{ label: 'Delivery', reason: 'r', afterKey: null }],
      [],
    );
    expect(other.key).toBe('delivery-2');
  });
});
