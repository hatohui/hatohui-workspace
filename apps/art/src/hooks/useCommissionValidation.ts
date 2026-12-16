'use client';

import { useState, type FocusEvent } from 'react';
import { useTranslation } from '@hatohui/i18n';
import type { OrderFormFieldDto } from '@hatohui/models';
import {
  COMMISSION_MIN_DEADLINE_DAYS,
  COMMISSION_REQUIRED_FIELDS,
  EMAIL_REGEX,
} from '@/constants/commission';
import {
  answerKey,
  answeredFields,
  isAnswerEmpty,
  isChoiceField,
  type FormAnswer,
  type OrderField,
} from '@/lib/order-form';
import type { useCommissionForm } from './useCommissionForm';
import type { useCommissionContact } from './useCommissionContact';

export function useCommissionValidation(
  form: ReturnType<typeof useCommissionForm>,
  contact: ReturnType<typeof useCommissionContact>,
) {
  const { t } = useTranslation('art');
  const [touched, setTouched] = useState<OrderField[]>([]);
  const [isRevealed, setIsRevealed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const { state, needsIdentity, layout } = form;
  const matched = state.matchedIdentity;
  const required = t('commission.form.errors.required');
  const email = state.clientEmail.trim();

  const answerError = (
    field: OrderFormFieldDto,
    answer: FormAnswer | undefined,
  ): string | null => {
    if (isAnswerEmpty(answer)) {
      if (!field.required) return null;
      if (field.kind === 'CHECKBOX') return t('commission.order.errors.tick');
      return isChoiceField(field)
        ? t('commission.order.errors.pick')
        : required;
    }
    const { min, max } = field.config;
    const number = answer?.number;
    if (
      number != null &&
      ((min != null && number < min) || (max != null && number > max))
    ) {
      return min != null && max != null
        ? t('commission.order.errors.between', { min, max })
        : min != null
          ? t('commission.order.errors.atLeast', { min })
          : t('commission.order.errors.atMost', { max });
    }
    return null;
  };

  const errors: Record<string, string | null> = {
    commissionType:
      form.pricing.needsType && !state.commissionTypeId
        ? t('commission.order.errors.pick')
        : null,
    clientName:
      needsIdentity && !matched && !state.clientName.trim() ? required : null,
    clientEmail:
      !needsIdentity || matched?.hasEmail
        ? null
        : !email
          ? required
          : EMAIL_REGEX.test(email)
            ? null
            : t('commission.form.invalidEmail'),
    contactValue: contact.needsValue && !contact.value.trim() ? required : null,
    idea: form.isIdeaEmpty ? t('commission.form.errors.ideaRequired') : null,
    acceptTerms:
      form.terms.isLoading || form.terms.isError
        ? t('commission.form.errors.termsUnavailable')
        : form.terms.version && !form.terms.isAccepted
          ? t('commission.form.errors.acceptTerms')
          : null,
    deadline: !state.deadline
      ? layout.deadline?.required
        ? required
        : null
      : new Date(`${state.deadline}T00:00:00`) < form.earliestDeadline
        ? t('commission.form.errors.deadlineTooSoon', {
            count: COMMISSION_MIN_DEADLINE_DAYS,
          })
        : null,
  };
  const questions = answeredFields(layout);
  for (const field of questions) {
    errors[answerKey(field.id)] = answerError(field, state.answers[field.id]);
  }
  const allFields: OrderField[] = [
    ...questions.map((field) => answerKey(field.id)),
    ...COMMISSION_REQUIRED_FIELDS,
  ];
  const errorOf = (field: OrderField) => errors[field] ?? null;

  const errorFor = (field: OrderField) =>
    isRevealed || touched.includes(field) ? errorOf(field) : null;

  const touch = (field: OrderField) =>
    setTouched((prev) => (prev.includes(field) ? prev : [...prev, field]));

  const focusField = (field: OrderField) =>
    document.getElementById(field)?.focus();

  const validateFields = (fields: readonly OrderField[]) => {
    setTouched((prev) => [...new Set([...prev, ...fields])]);
    setAttempt((prev) => prev + 1);
    const firstInvalid = fields.find(errorOf);
    if (firstInvalid) focusField(firstInvalid);
    return !firstInvalid;
  };

  const touchOnLeave =
    (field: OrderField) => (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) touch(field);
    };

  const reset = () => {
    setTouched([]);
    setIsRevealed(false);
  };

  return {
    errorFor,
    touch,
    touchOnLeave,
    validateFields,
    firstInvalid: () => allFields.find(errorOf) ?? null,
    hasError: (field: OrderField) => errorOf(field) !== null,
    focusField,
    /** Counts each try to move on, so a closed section can open to its error. */
    attempt,
    reveal: () => {
      setIsRevealed(true);
      setAttempt((prev) => prev + 1);
    },
    reset,
  };
}

export type CommissionValidation = ReturnType<typeof useCommissionValidation>;
