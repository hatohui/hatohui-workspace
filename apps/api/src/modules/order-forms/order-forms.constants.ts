import { OrderFormFieldKind, OrderFormSystemKey } from '@prisma/client';

export const ORDER_FORM_LIMITS = {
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

/** The kind each system block must keep, so the order can still be placed. */
export const SYSTEM_BLOCK_KINDS: Record<
  OrderFormSystemKey,
  OrderFormFieldKind
> = {
  IDEA: OrderFormFieldKind.LONG_TEXT,
  REFERENCES: OrderFormFieldKind.IMAGES,
  CONTACT: OrderFormFieldKind.CONTACT,
  GALLERY_CONSENT: OrderFormFieldKind.GALLERY_CONSENT,
  TERMS: OrderFormFieldKind.TERMS,
};

export const CHOICE_KINDS: readonly OrderFormFieldKind[] = [
  OrderFormFieldKind.SINGLE_CHOICE,
  OrderFormFieldKind.MULTI_CHOICE,
  OrderFormFieldKind.CHECKBOX,
];

/** Kinds only a system block may use. */
export const SYSTEM_ONLY_KINDS: readonly OrderFormFieldKind[] = [
  OrderFormFieldKind.IMAGES,
  OrderFormFieldKind.CONTACT,
  OrderFormFieldKind.GALLERY_CONSENT,
  OrderFormFieldKind.TERMS,
];

export const DEFAULT_FORM_LABELS = {
  option: 'Option',
  addons: 'Add-ons',
  idea: 'Your idea',
  deadline: 'When do you need it?',
  references: 'References',
  contact: 'About you',
  galleryConsent: 'Post the finished piece in the gallery',
  terms: 'Terms',
} as const;

export const DEFAULT_MAX_FILES = 5;
export const DEFAULT_IDEA_MAX_LENGTH = 5000;
