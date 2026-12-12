import { OrderFormFieldKind } from '@prisma/client';
import { CHOICE_KINDS } from '@/modules/order-forms/order-forms.constants';
import type {
  OrderAnswerDto,
  OrderFormAnswerDto,
  OrderFormDto,
  OrderFormFieldDto,
} from '@/modules/order-forms/dto/order-form.dto';

const DAY_MS = 86_400_000;

/** Kinds whose answers come from the order's own fields, not `answers`. */
const SYSTEM_ANSWERED_KINDS: readonly OrderFormFieldKind[] = [
  OrderFormFieldKind.IMAGES,
  OrderFormFieldKind.CONTACT,
  OrderFormFieldKind.GALLERY_CONSENT,
  OrderFormFieldKind.TERMS,
];

export function isRushDate(
  field: OrderFormFieldDto,
  date: string | null | undefined,
  now: Date,
): boolean {
  const { rushDays, rushAmount } = field.config;
  if (!date || !rushDays || !rushAmount) return false;
  const days = Math.round((new Date(date).getTime() - now.getTime()) / DAY_MS);
  return days < rushDays;
}

function isEmpty(answer: OrderFormAnswerDto | undefined): boolean {
  return (
    !answer ||
    ((answer.choiceIds?.length ?? 0) === 0 &&
      !answer.text?.trim() &&
      answer.number == null &&
      !answer.date)
  );
}

function answerProblem(
  field: OrderFormFieldDto,
  answer: OrderFormAnswerDto,
): string | null {
  const choiceIds = answer.choiceIds ?? [];
  if (CHOICE_KINDS.includes(field.kind)) {
    const known = new Set(field.choices.map((choice) => choice.id));
    if (choiceIds.some((id) => !known.has(id))) {
      return `"${field.label}" has a choice that isn't on the form`;
    }
    if (
      field.kind !== OrderFormFieldKind.MULTI_CHOICE &&
      choiceIds.length > 1
    ) {
      return `Pick one answer for "${field.label}"`;
    }
  }
  const { maxLength, min, max } = field.config;
  if (maxLength && (answer.text?.length ?? 0) > maxLength) {
    return `"${field.label}" is longer than ${maxLength} characters`;
  }
  if (answer.number != null) {
    if (min != null && answer.number < min) {
      return `"${field.label}" needs at least ${min}`;
    }
    if (max != null && answer.number > max) {
      return `"${field.label}" allows at most ${max}`;
    }
  }
  return null;
}

/**
 * Checks the client's answers against the form and keeps each with the
 * question's label and prices as they are now.
 */
export function snapshotAnswers(
  form: OrderFormDto,
  answers: OrderFormAnswerDto[],
  now = new Date(),
  partial = false,
): { answers: OrderAnswerDto[] } | { problem: string } {
  const byField = new Map(answers.map((answer) => [answer.fieldId, answer]));
  const fields = new Map(form.fields.map((field) => [field.id, field]));
  const stray = answers.find((answer) => !fields.has(answer.fieldId));
  if (stray) return { problem: 'An answer is for a question not on the form' };

  const snapshot: OrderAnswerDto[] = [];
  for (const field of form.fields) {
    if (field.systemKey || SYSTEM_ANSWERED_KINDS.includes(field.kind)) continue;
    const answer = byField.get(field.id);
    if (isEmpty(answer)) {
      if (field.required && !partial)
        return { problem: `"${field.label}" needs an answer` };
      continue;
    }
    const given = answer as OrderFormAnswerDto;
    const problem = answerProblem(field, given);
    if (problem) return { problem };

    const chosen = new Set(given.choiceIds ?? []);
    const rush = isRushDate(field, given.date, now);
    snapshot.push({
      fieldId: field.id,
      kind: field.kind,
      label: field.label,
      choices: field.choices
        .filter((choice) => chosen.has(choice.id))
        .map(({ label, priceMode, amount, maxAmount }) => ({
          label,
          priceMode,
          amount,
          maxAmount,
        })),
      text: given.text?.trim() || null,
      number: given.number ?? null,
      unitAmount:
        field.kind === OrderFormFieldKind.NUMBER
          ? (field.config.unitAmount ?? null)
          : null,
      date: given.date ?? null,
      rushAmount: rush ? (field.config.rushAmount ?? null) : null,
    });
  }
  return { answers: snapshot };
}
