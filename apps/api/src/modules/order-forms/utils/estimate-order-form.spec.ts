import { estimateOrderForm } from '@/modules/order-forms/utils/estimate-order-form';
import { snapshotAnswers } from '@/modules/order-forms/utils/order-form-answers';
import type {
  OrderFormAnswerDto,
  OrderFormDto,
  OrderFormFieldDto,
} from '@/modules/order-forms/dto/order-form.dto';

const NOW = new Date('2027-01-01T00:00:00Z');

function field(
  id: string,
  kind: OrderFormFieldDto['kind'],
  extra: Partial<OrderFormFieldDto> = {},
): OrderFormFieldDto {
  return {
    id,
    kind,
    systemKey: null,
    label: id,
    help: null,
    required: false,
    config: {},
    choices: [],
    ...extra,
  };
}

function choice(
  id: string,
  priceMode: 'FIXED' | 'STARTING_FROM' | 'RANGE' | 'PERCENTAGE',
  amount: number,
  maxAmount: number | null = null,
) {
  return {
    id,
    label: id,
    imageUrl: null,
    exampleTag: null,
    priceMode,
    amount,
    maxAmount,
  };
}

const form: OrderFormDto = {
  id: 'form',
  artistId: 'artist',
  commissionTypeId: 'type',
  status: 'PUBLISHED',
  version: 2,
  publishedAt: null,
  updatedAt: NOW.toISOString(),
  basePrice: 0,
  exampleTag: null,
  examplesHidden: false,
  fields: [
    field('size', 'SINGLE_CHOICE', {
      required: true,
      choices: [
        choice('half', 'FIXED', 4000),
        choice('full', 'RANGE', 6000, 9000),
      ],
    }),
    field('extras', 'MULTI_CHOICE', {
      choices: [
        choice('bg', 'STARTING_FROM', 1500),
        choice('commercial', 'PERCENTAGE', 50),
      ],
    }),
    field('shading', 'CHECKBOX', { choices: [choice('shade', 'FIXED', 500)] }),
    field('characters', 'NUMBER', { config: { unitAmount: 1500, max: 5 } }),
    field('date', 'DATE', { config: { rushDays: 7, rushAmount: 2000 } }),
    field('notes', 'SHORT_TEXT', { config: { maxLength: 10 } }),
    field('consent', 'GALLERY_CONSENT', {
      systemKey: 'GALLERY_CONSENT',
      config: { privateFee: 1000 },
    }),
  ],
};

function price(answers: OrderFormAnswerDto[], allowGalleryPost = true) {
  const result = snapshotAnswers(form, answers, NOW);
  if ('problem' in result) throw new Error(result.problem);
  return estimateOrderForm(form, result.answers, allowGalleryPost);
}

describe('estimateOrderForm', () => {
  it('prices a fixed choice', () => {
    expect(price([{ fieldId: 'size', choiceIds: ['half'] }])).toEqual({
      low: 4000,
      high: 4000,
    });
  });

  it('prices a range choice', () => {
    expect(price([{ fieldId: 'size', choiceIds: ['full'] }])).toEqual({
      low: 6000,
      high: 9000,
    });
  });

  it('leaves the top open for a "from" price', () => {
    expect(
      price([
        { fieldId: 'size', choiceIds: ['half'] },
        { fieldId: 'extras', choiceIds: ['bg'] },
      ]),
    ).toEqual({ low: 5500, high: null });
  });

  it('adds a ticked checkbox', () => {
    expect(
      price([
        { fieldId: 'size', choiceIds: ['half'] },
        { fieldId: 'shading', choiceIds: ['shade'] },
      ]),
    ).toEqual({ low: 4500, high: 4500 });
  });

  it('adds a price per unit', () => {
    expect(
      price([
        { fieldId: 'size', choiceIds: ['half'] },
        { fieldId: 'characters', number: 2 },
      ]),
    ).toEqual({ low: 7000, high: 7000 });
  });

  it('adds the rush fee only inside the window', () => {
    const size = { fieldId: 'size', choiceIds: ['half'] };
    expect(price([size, { fieldId: 'date', date: '2027-01-03' }])).toEqual({
      low: 6000,
      high: 6000,
    });
    expect(price([size, { fieldId: 'date', date: '2027-02-01' }])).toEqual({
      low: 4000,
      high: 4000,
    });
  });

  it('adds the private fee when kept out of the gallery', () => {
    expect(price([{ fieldId: 'size', choiceIds: ['half'] }], false)).toEqual({
      low: 5000,
      high: 5000,
    });
  });

  it('applies percents last, to the subtotal', () => {
    expect(
      price([
        { fieldId: 'size', choiceIds: ['half'] },
        { fieldId: 'shading', choiceIds: ['shade'] },
        { fieldId: 'extras', choiceIds: ['commercial'] },
      ]),
    ).toEqual({ low: 6750, high: 6750 });
  });

  it('has no estimate before anything priced is picked', () => {
    expect(estimateOrderForm(form, [], true)).toBeNull();
  });

  it('starts from the starting price, with percents on top', () => {
    const withBase = { ...form, basePrice: 8000 };
    expect(estimateOrderForm(withBase, [], true)).toEqual({
      low: 8000,
      high: 8000,
    });
    const result = snapshotAnswers(
      withBase,
      [{ fieldId: 'extras', choiceIds: ['commercial'] }],
      NOW,
      true,
    );
    if ('problem' in result) throw new Error(result.problem);
    expect(estimateOrderForm(withBase, result.answers, true)).toEqual({
      low: 12000,
      high: 12000,
    });
  });
});

describe('snapshotAnswers', () => {
  const problem = (answers: OrderFormAnswerDto[]) => {
    const result = snapshotAnswers(form, answers, NOW);
    return 'problem' in result ? result.problem : null;
  };

  it('needs an answer to a required question', () => {
    expect(problem([])).toContain('size');
  });

  it('refuses a choice from another question', () => {
    expect(problem([{ fieldId: 'size', choiceIds: ['bg'] }])).not.toBeNull();
  });

  it('refuses two picks for a single choice', () => {
    expect(
      problem([{ fieldId: 'size', choiceIds: ['half', 'full'] }]),
    ).not.toBeNull();
  });

  it('keeps numbers and text within their limits', () => {
    const size = { fieldId: 'size', choiceIds: ['half'] };
    expect(problem([size, { fieldId: 'characters', number: 6 }])).toContain(
      'at most 5',
    );
    expect(
      problem([size, { fieldId: 'notes', text: 'x'.repeat(11) }]),
    ).toContain('10 characters');
  });

  it('keeps labels and prices as they were', () => {
    const result = snapshotAnswers(
      form,
      [{ fieldId: 'size', choiceIds: ['full'] }],
      NOW,
    );
    expect('answers' in result && result.answers[0]).toEqual(
      expect.objectContaining({
        label: 'size',
        choices: [
          { label: 'full', priceMode: 'RANGE', amount: 6000, maxAmount: 9000 },
        ],
      }),
    );
  });
});

describe('snapshotAnswers while the client is still filling the form', () => {
  it('skips unanswered required questions', () => {
    expect('answers' in snapshotAnswers(form, [], NOW, true)).toBe(true);
  });
});
