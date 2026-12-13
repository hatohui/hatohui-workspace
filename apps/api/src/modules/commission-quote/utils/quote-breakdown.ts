import { PriceMode } from '@prisma/client';
import type { OrderAnswerDto } from '@/modules/order-forms/dto/order-form.dto';
import type { QuoteLineDto } from '@/modules/commission-quote/dto/quote-review.dto';

/**
 * How the form estimate adds up, line by line: the type's starting price,
 * then each priced choice, count, rush fee and percent add-on. Whatever the
 * lines don't explain (such as a private fee) stays in the first line, so
 * the lines always add up to the estimate.
 */
export function quoteBreakdown(
  answers: OrderAnswerDto[],
  estimate: number,
  typeLabel: string,
): QuoteLineDto[] {
  const fixed: QuoteLineDto[] = [];
  const percents: { label: string; percent: number }[] = [];

  for (const answer of answers) {
    for (const choice of answer.choices) {
      if (choice.priceMode === PriceMode.PERCENTAGE) {
        if (choice.amount > 0)
          percents.push({ label: choice.label, percent: choice.amount });
      } else if (choice.amount > 0) {
        fixed.push({ label: choice.label, amount: choice.amount });
      }
    }
    if (answer.unitAmount && answer.number) {
      fixed.push({
        label: `${answer.label} × ${answer.number}`,
        amount: answer.unitAmount * answer.number,
      });
    }
    if (answer.rushAmount) {
      fixed.push({ label: answer.label, amount: answer.rushAmount });
    }
  }

  const percentTotal = percents.reduce((sum, item) => sum + item.percent, 0);
  const subtotal = Math.round((estimate * 100) / (100 + percentTotal));
  const percentLines = percents.map((item) => ({
    label: `${item.label} (${item.percent}%)`,
    amount: Math.round((subtotal * item.percent) / 100),
  }));
  const explained = [...fixed, ...percentLines].reduce(
    (sum, line) => sum + line.amount,
    0,
  );
  const base = estimate - explained;
  return [{ label: typeLabel, amount: base }, ...fixed, ...percentLines].filter(
    (line, index) => index === 0 || line.amount !== 0,
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The date after this many working days, skipping Saturdays and Sundays. */
export function addWorkingDays(from: Date, days: number): Date {
  const date = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()),
  );
  let left = Math.max(0, Math.round(days));
  while (left > 0) {
    date.setTime(date.getTime() + DAY_MS);
    const weekday = date.getUTCDay();
    if (weekday !== 0 && weekday !== 6) left -= 1;
  }
  return date;
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}
