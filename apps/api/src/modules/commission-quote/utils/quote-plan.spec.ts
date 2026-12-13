import type { QuotePlanDto } from '@/modules/commission-quote/dto/quote-review.dto';
import { cleanOrderDraft, dueKeyIn, quotePlanProblem } from './quote-plan';

const base: QuotePlanDto = {
  quote: 15000,
  breakdown: [{ label: 'Full illustration', amount: 15000 }],
  stages: [
    { key: 'sketch', label: 'Sketch', days: 3 },
    { key: 'line-art', label: 'Line art', days: 4 },
    { key: 'rendering', label: 'Rendering', days: 5 },
  ],
  payments: [
    { label: null, stageKey: 'sketch', mode: 'PERCENT', value: 50 },
    { label: null, stageKey: 'delivery', mode: 'PERCENT', value: 50 },
  ],
  deadline: null,
  message: null,
};
const today = new Date('2026-12-14T09:00:00Z');

describe('cleanOrderDraft', () => {
  it('keeps the form price when the AI goes lower without a reason', () => {
    const plan = cleanOrderDraft(
      { quote: 12000, breakdown: [{ label: 'Base', amount: 12000 }] },
      base,
      today,
      0,
    );
    expect(plan?.quote).toBe(15000);
    expect(plan?.breakdown).toEqual(base.breakdown);
  });

  it('allows a lower price that a breakdown line explains', () => {
    const plan = cleanOrderDraft(
      {
        quote: 13000,
        breakdown: [
          { label: 'Full illustration', amount: 15000 },
          { label: 'Simple background', amount: -2000 },
        ],
      },
      base,
      today,
      0,
    );
    expect(plan?.quote).toBe(13000);
  });

  it("keeps the artist's keys and moves a step off a dropped stage", () => {
    const plan = cleanOrderDraft(
      {
        quote: 15000,
        stages: [{ label: 'line art', days: 4 }, { label: 'Rendering' }],
        finishInWorkingDays: 10,
      },
      base,
      today,
      0,
    );
    expect(plan?.stages.map((stage) => stage.key)).toEqual([
      'line-art',
      'rendering',
    ]);
    expect(plan?.payments[0].stageKey).toBe('line-art');
    expect(plan?.deadline).toBe('2026-12-28');
  });

  it('gives up on an answer without a price', () => {
    expect(cleanOrderDraft({}, base, today, 0)).toBeNull();
  });
});

describe('quotePlanProblem', () => {
  it('catches a step at a missing stage and percents over 100', () => {
    expect(
      quotePlanProblem({
        stages: [{ key: 'a', label: 'A', days: null }],
        payments: [{ label: null, stageKey: 'b', mode: 'PERCENT', value: 10 }],
      }),
    ).toMatch(/not in the quote/);
    expect(
      quotePlanProblem({
        stages: [{ key: 'a', label: 'A', days: null }],
        payments: [
          { label: null, stageKey: 'a', mode: 'PERCENT', value: 60 },
          { label: null, stageKey: 'delivery', mode: 'PERCENT', value: 60 },
        ],
      }),
    ).toMatch(/more than 100%/);
  });
});

describe('dueKeyIn', () => {
  it('falls back to delivery', () => {
    expect(dueKeyIn('x', ['x'], new Set())).toBe('delivery');
  });
});
