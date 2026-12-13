import type { OrderAnswerDto } from '@/modules/order-forms/dto/order-form.dto';
import { addWorkingDays, quoteBreakdown } from './quote-breakdown';

const answer = (extra: Partial<OrderAnswerDto>): OrderAnswerDto => ({
  fieldId: 'f',
  kind: 'SINGLE_CHOICE',
  label: 'Body',
  choices: [],
  text: null,
  number: null,
  unitAmount: null,
  date: null,
  rushAmount: null,
  ...extra,
});

describe('quoteBreakdown', () => {
  it('lists the starting price and each priced choice', () => {
    const lines = quoteBreakdown(
      [
        answer({
          choices: [
            {
              label: 'Full body',
              priceMode: 'FIXED',
              amount: 3000,
              maxAmount: null,
            },
          ],
        }),
        answer({
          label: 'Background',
          choices: [
            {
              label: 'Snowy forest',
              priceMode: 'FIXED',
              amount: 2000,
              maxAmount: null,
            },
          ],
        }),
      ],
      15000,
      'Full illustration',
    );
    expect(lines).toEqual([
      { label: 'Full illustration', amount: 10000 },
      { label: 'Full body', amount: 3000 },
      { label: 'Snowy forest', amount: 2000 },
    ]);
  });

  it('works out percent add-ons on the subtotal and still adds up', () => {
    const lines = quoteBreakdown(
      [
        answer({
          choices: [
            {
              label: 'Commercial use',
              priceMode: 'PERCENTAGE',
              amount: 50,
              maxAmount: null,
            },
          ],
        }),
        answer({ label: 'Characters', number: 2, unitAmount: 1000 }),
      ],
      15000,
      'Bust',
    );
    expect(lines.reduce((sum, line) => sum + line.amount, 0)).toBe(15000);
    expect(lines).toContainEqual({
      label: 'Commercial use (50%)',
      amount: 5000,
    });
    expect(lines).toContainEqual({ label: 'Characters × 2', amount: 2000 });
  });
});

describe('addWorkingDays', () => {
  it('skips weekends', () => {
    // Friday Dec 11 2026 plus one working day is Monday Dec 14
    expect(
      addWorkingDays(new Date('2026-12-11T10:00:00Z'), 1).toISOString(),
    ).toBe('2026-12-14T00:00:00.000Z');
  });
});
