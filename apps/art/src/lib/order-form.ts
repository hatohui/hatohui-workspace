import type {
  OrderFormAnswerDto,
  OrderFormDto,
  OrderFormFieldDto,
} from '@hatohui/models';
import type {
  CommissionRequiredField,
  OrderStep,
} from '@/constants/commission';

export type FormAnswer = Omit<OrderFormAnswerDto, 'fieldId'>;
export type FormAnswers = Record<string, FormAnswer>;
export type AnswerKey = `answer-${string}`;
export type OrderField = CommissionRequiredField | AnswerKey;

const PRICED_KINDS: readonly OrderFormFieldDto['kind'][] = [
  'SINGLE_CHOICE',
  'MULTI_CHOICE',
  'CHECKBOX',
  'NUMBER',
];
const TEXT_KINDS: readonly OrderFormFieldDto['kind'][] = [
  'SHORT_TEXT',
  'LONG_TEXT',
];
const CHOICE_KINDS: readonly OrderFormFieldDto['kind'][] = [
  'SINGLE_CHOICE',
  'MULTI_CHOICE',
  'CHECKBOX',
];

const DAY_MS = 86_400_000;

export const answerKey = (fieldId: string): AnswerKey => `answer-${fieldId}`;

export const isChoiceField = (field: OrderFormFieldDto) =>
  CHOICE_KINDS.includes(field.kind);

/** A required question with one possible answer needs no picking. */
export const isAutoAnswered = (field: OrderFormFieldDto) =>
  field.kind === 'SINGLE_CHOICE' &&
  field.required &&
  field.choices.length === 1;

export function isAnswerEmpty(answer: FormAnswer | undefined): boolean {
  return (
    !answer ||
    ((answer.choiceIds?.length ?? 0) === 0 &&
      !answer.text?.trim() &&
      answer.number == null &&
      !answer.date)
  );
}

export function daysUntil(date: string): number {
  const target = new Date(`${date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / DAY_MS);
}

export interface OrderFormLayout {
  form: OrderFormDto | null;
  /** Priced questions the client answers, in form order */
  priced: OrderFormFieldDto[];
  /** Questions with a single answer, chosen for the client */
  autoAnswered: OrderFormFieldDto[];
  /** Free-text questions beside the idea */
  questions: OrderFormFieldDto[];
  /** The first date question, whose answer is the order's deadline */
  deadline: OrderFormFieldDto | null;
  /** Any later date questions */
  dates: OrderFormFieldDto[];
  idea: OrderFormFieldDto | null;
  references: OrderFormFieldDto | null;
  contact: OrderFormFieldDto | null;
  gallery: OrderFormFieldDto | null;
  terms: OrderFormFieldDto | null;
}

export function layoutOf(form: OrderFormDto | null): OrderFormLayout {
  const fields = form?.fields ?? [];
  const own = fields.filter((field) => !field.systemKey);
  const system = (key: OrderFormFieldDto['systemKey']) =>
    fields.find((field) => field.systemKey === key) ?? null;
  const dates = own.filter((field) => field.kind === 'DATE');
  const priced = own.filter((field) => PRICED_KINDS.includes(field.kind));

  return {
    form,
    priced: priced.filter((field) => !isAutoAnswered(field)),
    autoAnswered: priced.filter(isAutoAnswered),
    questions: own.filter((field) => TEXT_KINDS.includes(field.kind)),
    deadline: dates[0] ?? null,
    dates: dates.slice(1),
    idea: system('IDEA'),
    references: system('REFERENCES'),
    contact: system('CONTACT'),
    gallery: system('GALLERY_CONSENT'),
    terms: system('TERMS'),
  };
}

/** Every question the client answers through `answers`, in form order. */
export function answeredFields(layout: OrderFormLayout): OrderFormFieldDto[] {
  return [...layout.priced, ...layout.questions, ...layout.dates];
}

/** The answers sent to the server: only questions on this form, none empty. */
export function buildAnswers(
  layout: OrderFormLayout,
  answers: FormAnswers,
  deadline: string,
): OrderFormAnswerDto[] {
  const result: OrderFormAnswerDto[] = [];
  for (const field of layout.form?.fields ?? []) {
    if (layout.autoAnswered.includes(field)) {
      result.push({ fieldId: field.id, choiceIds: [field.choices[0].id] });
      continue;
    }
    if (field === layout.deadline) {
      if (deadline) result.push({ fieldId: field.id, date: deadline });
      continue;
    }
    if (!answeredFields(layout).includes(field)) continue;
    const answer = answers[field.id];
    if (isAnswerEmpty(answer)) continue;
    const known = new Set(field.choices.map((choice) => choice.id));
    const choiceIds = answer.choiceIds?.filter((id) => known.has(id));
    result.push({
      fieldId: field.id,
      ...(choiceIds?.length ? { choiceIds } : {}),
      ...(answer.text?.trim() ? { text: answer.text.trim() } : {}),
      ...(answer.number != null ? { number: answer.number } : {}),
      ...(answer.date ? { date: answer.date } : {}),
    });
  }
  return result;
}

const DETAILS_FIELDS: CommissionRequiredField[] = [
  'clientName',
  'clientEmail',
  'contactValue',
  'deadline',
];

/** Which fields each step checks before moving on. */
export function stepFields(
  layout: OrderFormLayout,
  isDesktop: boolean,
): Record<OrderStep, readonly OrderField[]> {
  const keys = (fields: OrderFormFieldDto[]) =>
    fields.map((field) => answerKey(field.id));
  const priced = keys(layout.priced);
  const questions = keys(layout.questions);
  const details = [...DETAILS_FIELDS, ...keys(layout.dates)];

  return isDesktop
    ? {
        choices: ['commissionType', ...priced],
        idea: ['idea', ...questions],
        details,
        review: ['acceptTerms'],
      }
    : {
        choices: ['commissionType', ...priced, 'idea', ...questions],
        idea: [],
        details,
        review: ['acceptTerms'],
      };
}
