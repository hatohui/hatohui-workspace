import type {
  OrderFormChoiceDto,
  OrderFormDto,
  OrderFormFieldConfigDto,
  OrderFormFieldDto,
  SaveOrderFormDto,
} from '@hatohui/models';

export type FieldKind = OrderFormFieldDto['kind'];
export type SystemKey = NonNullable<OrderFormFieldDto['systemKey']>;
export type PriceMode = OrderFormChoiceDto['priceMode'];

/** How a question looks in the builder's kind menu. */
export type QuestionStyle = 'pictures' | 'list' | 'text' | 'number' | 'date';

export const QUESTION_STYLES: readonly QuestionStyle[] = [
  'pictures',
  'list',
  'text',
  'number',
  'date',
];

/** Same limits the server checks. */
export const BUILDER_LIMITS = {
  fields: 40,
  choices: 30,
  label: 120,
  help: 300,
  maxLength: 5000,
  maxFiles: 10,
  amount: 10_000_000,
  percent: 500,
  rushDays: 365,
} as const;

/** System blocks a client can never skip. */
const ALWAYS_REQUIRED: readonly SystemKey[] = ['IDEA', 'CONTACT', 'TERMS'];

export interface BuilderChoice {
  key: string;
  label: string;
  imageUrl: string | null;
  /** Gallery tag that narrows the examples once a client picks this. */
  exampleTag: string | null;
  priceMode: PriceMode;
  /** Null until the artist types a price. */
  amount: number | null;
  maxAmount: number | null;
}

export interface BuilderField {
  key: string;
  kind: FieldKind;
  systemKey: SystemKey | null;
  label: string;
  help: string;
  required: boolean;
  config: OrderFormFieldConfigDto;
  choices: BuilderChoice[];
}

export interface BuilderDoc {
  basePrice: number;
  /** Null shows the type's own tag. */
  exampleTag: string | null;
  examplesHidden: boolean;
  fields: BuilderField[];
}

export interface BuilderProblem {
  fieldKey: string;
  choiceKey?: string;
  /** Which input the problem sits on. */
  target:
    'label' | 'choiceLabel' | 'amount' | 'maxAmount' | 'choices' | 'range';
}

let keySeed = 0;
export const newKey = (prefix = 'k') => `${prefix}-${Date.now()}-${keySeed++}`;

const CHOICE_KINDS: readonly FieldKind[] = [
  'SINGLE_CHOICE',
  'MULTI_CHOICE',
  'CHECKBOX',
];

export const isChoiceKind = (kind: FieldKind) => CHOICE_KINDS.includes(kind);

/** Whether the artist can make the question optional. */
export const canBeOptional = (field: BuilderField) =>
  !field.systemKey || !ALWAYS_REQUIRED.includes(field.systemKey);

export const canRemove = (field: BuilderField) => !field.systemKey;

export function styleOf(field: BuilderField): QuestionStyle | null {
  if (field.systemKey) return null;
  if (field.kind === 'NUMBER') return 'number';
  if (field.kind === 'DATE') return 'date';
  if (field.kind === 'SHORT_TEXT' || field.kind === 'LONG_TEXT') return 'text';
  return field.config.display === 'PICTURES' ? 'pictures' : 'list';
}

export function toBuilderDoc(form: OrderFormDto): BuilderDoc {
  return {
    basePrice: form.basePrice,
    exampleTag: form.exampleTag,
    examplesHidden: form.examplesHidden,
    fields: form.fields.map((field) => ({
      key: newKey('f'),
      kind: field.kind,
      systemKey: field.systemKey,
      label: field.label,
      help: field.help ?? '',
      required: field.required,
      config: { ...field.config },
      choices: field.choices.map((choice) => ({
        key: newKey('c'),
        label: choice.label,
        imageUrl: choice.imageUrl,
        exampleTag: choice.exampleTag,
        priceMode: choice.priceMode,
        amount: choice.amount,
        maxAmount: choice.maxAmount,
      })),
    })),
  };
}

export function toSaveDto(doc: BuilderDoc): SaveOrderFormDto {
  return {
    basePrice: doc.basePrice,
    exampleTag: doc.exampleTag,
    examplesHidden: doc.examplesHidden,
    fields: doc.fields.map((field) => ({
      kind: field.kind,
      systemKey: field.systemKey,
      label: field.label.trim(),
      help: field.help.trim() || null,
      required: field.required,
      config: field.config,
      choices: isChoiceKind(field.kind)
        ? field.choices.map((choice) => ({
            label: choice.label.trim(),
            imageUrl: choice.imageUrl ?? undefined,
            exampleTag: choice.exampleTag,
            priceMode: choice.priceMode,
            amount: choice.amount ?? 0,
            maxAmount:
              choice.priceMode === 'RANGE'
                ? (choice.maxAmount ?? undefined)
                : undefined,
          }))
        : [],
    })),
  };
}

/** The builder's question as the order form would show it. */
export function toFieldDto(field: BuilderField): OrderFormFieldDto {
  return {
    id: field.key,
    kind: field.kind,
    systemKey: field.systemKey,
    label: field.label,
    help: field.help || null,
    required: field.required,
    config: field.config,
    choices: field.choices.map((choice) => ({
      id: choice.key,
      label: choice.label,
      imageUrl: choice.imageUrl,
      exampleTag: choice.exampleTag,
      priceMode: choice.priceMode,
      amount: choice.amount ?? 0,
      maxAmount: choice.maxAmount,
    })),
  };
}

export function newChoice(label = ''): BuilderChoice {
  return {
    key: newKey('c'),
    label,
    imageUrl: null,
    exampleTag: null,
    priceMode: 'FIXED',
    amount: null,
    maxAmount: null,
  };
}

export function newField(style: QuestionStyle, label: string): BuilderField {
  const base = {
    key: newKey('f'),
    systemKey: null,
    label,
    help: '',
    required: true,
  };
  switch (style) {
    case 'pictures':
      return {
        ...base,
        kind: 'SINGLE_CHOICE',
        config: { display: 'PICTURES' },
        choices: [newChoice()],
      };
    case 'list':
      return {
        ...base,
        kind: 'SINGLE_CHOICE',
        config: { display: 'CARDS' },
        choices: [newChoice()],
      };
    case 'text':
      return { ...base, kind: 'SHORT_TEXT', config: {}, choices: [] };
    case 'number':
      return {
        ...base,
        kind: 'NUMBER',
        config: { min: 1, unitAmount: 0 },
        choices: [],
      };
    case 'date':
      return {
        ...base,
        kind: 'DATE',
        required: false,
        config: {},
        choices: [],
      };
  }
}

/** Changes a question's look while keeping what still fits. */
export function restyle(
  field: BuilderField,
  style: QuestionStyle,
): BuilderField {
  if (styleOf(field) === style) return field;
  const fresh = newField(style, field.label);
  const keepChoices =
    (style === 'pictures' || style === 'list') && isChoiceKind(field.kind);
  return {
    ...fresh,
    key: field.key,
    help: field.help,
    required: field.required,
    kind: keepChoices
      ? field.kind === 'CHECKBOX'
        ? 'SINGLE_CHOICE'
        : field.kind
      : fresh.kind,
    choices: keepChoices ? field.choices : fresh.choices,
  };
}

export function duplicateField(
  field: BuilderField,
  label: string,
): BuilderField {
  return {
    ...field,
    key: newKey('f'),
    label,
    config: { ...field.config },
    choices: field.choices.map((choice) => ({ ...choice, key: newKey('c') })),
  };
}

export function findProblems(doc: BuilderDoc): BuilderProblem[] {
  const problems: BuilderProblem[] = [];
  for (const field of doc.fields) {
    if (!field.label.trim()) {
      problems.push({ fieldKey: field.key, target: 'label' });
    }
    if (!isChoiceKind(field.kind)) {
      const { min, max } = field.config;
      if (min != null && max != null && min > max) {
        problems.push({ fieldKey: field.key, target: 'range' });
      }
      continue;
    }
    if (field.choices.length === 0) {
      problems.push({ fieldKey: field.key, target: 'choices' });
    }
    for (const choice of field.choices) {
      const at = { fieldKey: field.key, choiceKey: choice.key };
      if (!choice.label.trim() && field.kind !== 'CHECKBOX') {
        problems.push({ ...at, target: 'choiceLabel' });
      }
      if (
        choice.amount == null ||
        (choice.priceMode === 'PERCENTAGE' &&
          choice.amount > BUILDER_LIMITS.percent)
      ) {
        problems.push({ ...at, target: 'amount' });
      } else if (
        choice.priceMode === 'RANGE' &&
        (choice.maxAmount == null || choice.maxAmount <= choice.amount)
      ) {
        problems.push({ ...at, target: 'maxAmount' });
      }
    }
  }
  return problems;
}

export interface PriceSpan {
  low: number;
  /** Null when some answer leaves the top open. */
  high: number | null;
  /** Most a percent can add, in whole percents. */
  percent: number;
}

const addSpan = (a: PriceSpan, b: PriceSpan): PriceSpan => ({
  low: a.low + b.low,
  high: a.high == null || b.high == null ? null : a.high + b.high,
  percent: a.percent + b.percent,
});

const ZERO: PriceSpan = { low: 0, high: 0, percent: 0 };

function choiceSpan(choice: BuilderChoice): PriceSpan {
  const amount = choice.amount ?? 0;
  if (choice.priceMode === 'PERCENTAGE') return { ...ZERO, percent: amount };
  if (choice.priceMode === 'STARTING_FROM')
    return { low: amount, high: null, percent: 0 };
  if (choice.priceMode === 'RANGE')
    return {
      low: amount,
      high: Math.max(amount, choice.maxAmount ?? amount),
      percent: 0,
    };
  return { low: amount, high: amount, percent: 0 };
}

/** What one question can add to the price, before percents. */
export function fieldSpan(field: BuilderField): PriceSpan | null {
  const spans = field.choices.map(choiceSpan);
  switch (field.kind) {
    case 'SINGLE_CHOICE': {
      if (spans.length === 0) return null;
      const low = field.required ? Math.min(...spans.map((s) => s.low)) : 0;
      const high = spans.some((s) => s.high == null)
        ? null
        : Math.max(...spans.map((s) => s.high ?? 0));
      const percent = Math.max(...spans.map((s) => s.percent));
      return { low, high, percent };
    }
    case 'MULTI_CHOICE':
    case 'CHECKBOX': {
      if (spans.length === 0) return null;
      const total = spans.reduce(addSpan, ZERO);
      const low =
        field.required && field.kind === 'MULTI_CHOICE'
          ? Math.min(...spans.map((s) => s.low))
          : 0;
      return { ...total, low };
    }
    case 'NUMBER': {
      const unit = field.config.unitAmount ?? 0;
      if (!unit) return null;
      const least = field.config.min ?? (field.required ? 1 : 0);
      const most = field.config.max;
      return {
        low: unit * (field.required ? least : 0),
        high: most == null ? null : unit * most,
        percent: 0,
      };
    }
    case 'DATE':
      return field.config.rushAmount
        ? { low: 0, high: field.config.rushAmount, percent: 0 }
        : null;
    case 'GALLERY_CONSENT':
      return field.config.privateFee
        ? { low: 0, high: field.config.privateFee, percent: 0 }
        : null;
    default:
      return null;
  }
}

export interface PriceLine {
  fieldKey: string;
  label: string;
  span: PriceSpan;
}

export interface FormPrice {
  low: number;
  high: number | null;
  lines: PriceLine[];
}

const withPercent = (value: number, percent: number) =>
  value + Math.round((value * percent) / 100);

/** Lowest and highest a client can pay, the way the server adds it up. */
export function formPrice(doc: BuilderDoc): FormPrice {
  const lines = doc.fields.flatMap((field) => {
    const span = fieldSpan(field);
    return span ? [{ fieldKey: field.key, label: field.label, span }] : [];
  });
  const start: PriceSpan = {
    low: doc.basePrice,
    high: doc.basePrice,
    percent: 0,
  };
  const total = lines.reduce<PriceSpan>(
    (sum, line) => addSpan(sum, line.span),
    start,
  );
  return {
    low: total.low,
    high: total.high == null ? null : withPercent(total.high, total.percent),
    lines,
  };
}

export interface PreviewAnswer {
  choiceKeys?: string[];
  number?: number;
  date?: string;
}

/** Price of filled-in preview answers, the way the server adds it up. */
export function estimateAnswers(
  doc: BuilderDoc,
  answers: Record<string, PreviewAnswer>,
  keepsPrivate: boolean,
  isRushDate: (date: string, days: number) => boolean,
): { low: number; high: number | null } {
  let span: PriceSpan = { low: doc.basePrice, high: doc.basePrice, percent: 0 };
  for (const field of doc.fields) {
    const answer = answers[field.key];
    const picked =
      field.kind === 'SINGLE_CHOICE' &&
      field.required &&
      field.choices.length === 1
        ? field.choices
        : field.choices.filter((choice) =>
            answer?.choiceKeys?.includes(choice.key),
          );
    for (const choice of picked) span = addSpan(span, choiceSpan(choice));
    const unit = field.config.unitAmount ?? 0;
    if (field.kind === 'NUMBER' && unit && answer?.number) {
      const add = unit * answer.number;
      span = addSpan(span, { low: add, high: add, percent: 0 });
    }
    const { rushAmount, rushDays } = field.config;
    if (
      field.kind === 'DATE' &&
      answer?.date &&
      rushAmount &&
      rushDays &&
      isRushDate(answer.date, rushDays)
    ) {
      span = addSpan(span, { low: rushAmount, high: rushAmount, percent: 0 });
    }
    if (field.kind === 'GALLERY_CONSENT' && keepsPrivate) {
      const fee = field.config.privateFee ?? 0;
      span = addSpan(span, { low: fee, high: fee, percent: 0 });
    }
  }
  return {
    low: withPercent(span.low, span.percent),
    high: span.high == null ? null : withPercent(span.high, span.percent),
  };
}

export type FormChange =
  | { kind: 'basePrice'; from: number; to: number }
  | { kind: 'added'; label: string }
  | { kind: 'removed'; label: string }
  | { kind: 'renamed'; from: string; to: string }
  | { kind: 'required'; label: string; required: boolean }
  | { kind: 'choiceAdded'; label: string; choice: string }
  | { kind: 'choiceRemoved'; label: string; choice: string }
  | {
      kind: 'choicePrice';
      label: string;
      choice: string;
      from: OrderFormChoiceDto;
      to: OrderFormChoiceDto;
    }
  | { kind: 'edited'; label: string }
  | { kind: 'reordered' };

const samePrice = (a: OrderFormChoiceDto, b: OrderFormChoiceDto) =>
  a.priceMode === b.priceMode &&
  a.amount === b.amount &&
  (a.priceMode !== 'RANGE' || a.maxAmount === b.maxAmount);

const configKey = (config: OrderFormFieldConfigDto) =>
  JSON.stringify(
    Object.entries(config)
      .filter(([, value]) => value != null)
      .sort(([a], [b]) => a.localeCompare(b)),
  );

const fieldIdentity = (field: OrderFormFieldDto) =>
  field.systemKey ?? `${field.kind}:${field.label.trim().toLowerCase()}`;

function fieldChanges(
  before: OrderFormFieldDto,
  after: OrderFormFieldDto,
): FormChange[] {
  const label = after.label;
  const changes: FormChange[] = [];
  if (before.label.trim() !== after.label.trim()) {
    changes.push({ kind: 'renamed', from: before.label, to: after.label });
  }
  if (before.required !== after.required) {
    changes.push({ kind: 'required', label, required: after.required });
  }
  const beforeChoices = new Map(
    before.choices.map((choice) => [choice.label.trim(), choice]),
  );
  const afterNames = new Set(after.choices.map((c) => c.label.trim()));
  for (const choice of after.choices) {
    const old = beforeChoices.get(choice.label.trim());
    if (!old) {
      changes.push({ kind: 'choiceAdded', label, choice: choice.label });
    } else if (!samePrice(old, choice)) {
      changes.push({
        kind: 'choicePrice',
        label,
        choice: choice.label,
        from: old,
        to: choice,
      });
    }
  }
  for (const choice of before.choices) {
    if (!afterNames.has(choice.label.trim())) {
      changes.push({ kind: 'choiceRemoved', label, choice: choice.label });
    }
  }
  const imagesSame = after.choices.every((choice) => {
    const old = beforeChoices.get(choice.label.trim());
    return !old || old.imageUrl === choice.imageUrl;
  });
  const sameRest =
    before.kind === after.kind &&
    (before.help ?? '') === (after.help ?? '') &&
    configKey(before.config) === configKey(after.config) &&
    imagesSame;
  if (changes.length === 0 && !sameRest) {
    changes.push({ kind: 'edited', label });
  }
  return changes;
}

/** What publishing would change for clients, in the artist's words. */
export function diffForms(
  published: OrderFormDto | null,
  draft: BuilderDoc,
): FormChange[] {
  const after = draft.fields.map(toFieldDto);
  if (!published)
    return after.map((field) => ({ kind: 'added', label: field.label }));

  const changes: FormChange[] = [];
  if (published.basePrice !== draft.basePrice) {
    changes.push({
      kind: 'basePrice',
      from: published.basePrice,
      to: draft.basePrice,
    });
  }
  const before = new Map(published.fields.map((f) => [fieldIdentity(f), f]));
  const matched = new Set<string>();
  for (const field of after) {
    const id = fieldIdentity(field);
    const old = before.get(id);
    if (!old) {
      changes.push({ kind: 'added', label: field.label });
      continue;
    }
    matched.add(id);
    changes.push(...fieldChanges(old, field));
  }
  for (const field of published.fields) {
    if (!matched.has(fieldIdentity(field))) {
      changes.push({ kind: 'removed', label: field.label });
    }
  }
  const order = (fields: OrderFormFieldDto[]) =>
    fields
      .map(fieldIdentity)
      .filter((id) => matched.has(id))
      .join('|');
  if (order(published.fields) !== order(after)) {
    changes.push({ kind: 'reordered' });
  }
  return changes;
}

/** Starting points for a type's first form. */
export type SetupTemplate = 'current' | 'simple' | 'blank';

export const SETUP_TEMPLATES: readonly SetupTemplate[] = [
  'current',
  'simple',
  'blank',
];

/** How many of the artist's own questions the Simple start keeps. */
const SIMPLE_QUESTIONS = 2;

/**
 * A first form built from the default one: all of it, the first two choice
 * questions (size and background), or only the questions every form has.
 */
export function setupDoc(
  base: BuilderDoc,
  template: SetupTemplate,
): BuilderDoc {
  if (template === 'current') return base;
  let kept = 0;
  const fields = base.fields.filter((field) => {
    if (field.systemKey) return true;
    if (template === 'blank') return false;
    if (!isChoiceKind(field.kind) || kept >= SIMPLE_QUESTIONS) return false;
    kept += 1;
    return true;
  });
  return { ...base, fields };
}

/** The artist's own questions that change the price, for the setup's price step. */
export const pricedQuestions = (doc: BuilderDoc) =>
  doc.fields.flatMap((field) => {
    if (field.systemKey) return [];
    const span = fieldSpan(field);
    return span ? [{ field, span }] : [];
  });
