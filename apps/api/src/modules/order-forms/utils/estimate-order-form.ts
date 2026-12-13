import { PriceMode } from '@prisma/client';
import type {
  OrderAnswerDto,
  OrderFormDto,
} from '@/modules/order-forms/dto/order-form.dto';

export interface FormEstimate {
  low: number;
  high: number | null;
}

/**
 * Price range of a filled form, from the answer snapshot: the starting
 * price, fixed amounts, then per-unit and rush amounts, the private fee, and
 * percents last on the subtotal. A "from" price leaves the top open.
 */
export function estimateOrderForm(
  form: OrderFormDto,
  answers: OrderAnswerDto[],
  allowGalleryPost: boolean,
): FormEstimate | null {
  let low = form.basePrice;
  let high: number | null = form.basePrice;
  let percent = 0;
  let priced = form.basePrice > 0;
  const add = (min: number, max: number | null) => {
    low += min;
    high = high == null || max == null ? null : high + max;
  };

  for (const answer of answers) {
    for (const choice of answer.choices) {
      priced = true;
      if (choice.priceMode === PriceMode.PERCENTAGE) percent += choice.amount;
      else if (choice.priceMode === PriceMode.STARTING_FROM)
        add(choice.amount, null);
      else if (choice.priceMode === PriceMode.RANGE)
        add(choice.amount, choice.maxAmount ?? choice.amount);
      else add(choice.amount, choice.amount);
    }
    if (answer.unitAmount && answer.number) {
      priced = true;
      add(answer.unitAmount * answer.number, answer.unitAmount * answer.number);
    }
    if (answer.rushAmount) add(answer.rushAmount, answer.rushAmount);
  }

  const privateFee = form.fields.find(
    (field) => field.kind === 'GALLERY_CONSENT',
  )?.config.privateFee;
  if (!allowGalleryPost && privateFee) add(privateFee, privateFee);

  if (!priced) return null;
  const withPercent = (value: number) =>
    value + Math.round((value * percent) / 100);
  return {
    low: withPercent(low),
    high: high == null ? null : withPercent(high),
  };
}
