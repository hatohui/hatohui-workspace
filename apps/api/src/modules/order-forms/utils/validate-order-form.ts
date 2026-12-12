import { OrderFormSystemKey, PriceMode } from '@prisma/client';
import {
  CHOICE_KINDS,
  ORDER_FORM_LIMITS,
  SYSTEM_BLOCK_KINDS,
  SYSTEM_ONLY_KINDS,
} from '@/modules/order-forms/order-forms.constants';
import type {
  SaveOrderFormChoiceDto,
  SaveOrderFormFieldDto,
} from '@/modules/order-forms/dto/order-form.dto';

/** System blocks a client can never skip. */
const ALWAYS_REQUIRED: readonly OrderFormSystemKey[] = [
  OrderFormSystemKey.IDEA,
  OrderFormSystemKey.CONTACT,
  OrderFormSystemKey.TERMS,
];

function choiceProblem(choice: SaveOrderFormChoiceDto): string | null {
  if (
    choice.priceMode === PriceMode.PERCENTAGE &&
    choice.amount > ORDER_FORM_LIMITS.percent
  ) {
    return `"${choice.label}" adds more than ${ORDER_FORM_LIMITS.percent}%`;
  }
  if (
    choice.priceMode === PriceMode.RANGE &&
    (choice.maxAmount == null || choice.maxAmount <= choice.amount)
  ) {
    return `"${choice.label}" needs a top price above its starting price`;
  }
  return null;
}

function fieldProblem(field: SaveOrderFormFieldDto): string | null {
  const choices = field.choices ?? [];
  if (field.systemKey) {
    if (SYSTEM_BLOCK_KINDS[field.systemKey] !== field.kind) {
      return `"${field.label}" can't change what kind of question it is`;
    }
  } else if (SYSTEM_ONLY_KINDS.includes(field.kind)) {
    return `"${field.label}" can only be added once, as the built-in block`;
  }
  if (!CHOICE_KINDS.includes(field.kind) && choices.length > 0) {
    return `"${field.label}" doesn't take choices`;
  }
  if (field.kind === 'CHECKBOX' && choices.length > 1) {
    return `"${field.label}" can only have one price`;
  }
  if (
    (field.kind === 'SINGLE_CHOICE' || field.kind === 'MULTI_CHOICE') &&
    choices.length === 0
  ) {
    return `"${field.label}" needs at least one choice`;
  }
  const { min, max } = field.config ?? {};
  if (min != null && max != null && min > max) {
    return `"${field.label}" has a smallest number above its largest`;
  }
  for (const choice of choices) {
    const problem = choiceProblem(choice);
    if (problem) return problem;
  }
  return null;
}

/**
 * Checks a form the artist saved and returns it with system blocks forced to
 * their kind's rules, or the first problem in plain words.
 */
export function validateOrderForm(
  fields: SaveOrderFormFieldDto[],
): { fields: SaveOrderFormFieldDto[] } | { problem: string } {
  const seen = new Set<OrderFormSystemKey>();
  for (const field of fields) {
    if (field.systemKey) {
      if (seen.has(field.systemKey)) {
        return { problem: `"${field.label}" is in the form twice` };
      }
      seen.add(field.systemKey);
    }
    const problem = fieldProblem(field);
    if (problem) return { problem };
  }
  const missing = Object.keys(SYSTEM_BLOCK_KINDS).filter(
    (key) => !seen.has(key as OrderFormSystemKey),
  );
  if (missing.length > 0) {
    return { problem: `The form is missing a built-in block: ${missing[0]}` };
  }
  return {
    fields: fields.map((field) =>
      field.systemKey && ALWAYS_REQUIRED.includes(field.systemKey)
        ? { ...field, required: true }
        : field,
    ),
  };
}
