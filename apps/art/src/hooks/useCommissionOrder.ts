'use client';

import { useState, type FormEvent } from 'react';
import { stepFields } from '@/lib/order-form';
import { useCommissionForm } from './useCommissionForm';
import { useCommissionContact } from './useCommissionContact';
import { useCommissionValidation } from './useCommissionValidation';
import { useCommissionSteps } from './useCommissionSteps';
import { useCommissionPriceLabels } from './useCommissionPriceLabels';
import { useCommissionExampleGallery } from './useCommissionExampleGallery';
import { useOrderSummary } from './useOrderSummary';

export function useCommissionOrder(artistId: string, isDesktop: boolean) {
  const form = useCommissionForm(artistId);
  const contact = useCommissionContact(form);
  const validation = useCommissionValidation(form, contact);
  const steps = useCommissionSteps(
    validation,
    isDesktop,
    stepFields(form.layout),
  );
  const labels = useCommissionPriceLabels(form.catalog);
  const summary = useOrderSummary(form, labels);
  const examples = useCommissionExampleGallery(
    artistId,
    form.catalog,
    form.state.commissionTypeId,
    { form: form.layout.form, answers: form.answers },
  );
  const [isClearOpen, setIsClearOpen] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!steps.isLast) {
      steps.next();
      return;
    }
    if (steps.showFirstError()) return;
    void form.submit();
  };

  return {
    form,
    contact,
    validation,
    steps,
    labels,
    summary,
    examples,
    hasExamples: examples.hasPlace,
    onSubmit,
    isClearOpen,
    setIsClearOpen,
    clear: () => {
      form.reset();
      validation.reset();
      steps.goTo('choices');
    },
  };
}
