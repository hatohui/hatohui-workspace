'use client';

import { useEffect } from 'react';
import { Skeleton } from '@hatohui/ui';
import { CARD_CLASS } from '@/constants/ui';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { useOrderChoiceSections } from '@/hooks/useOrderChoiceSections';
import { useOrderFieldText } from '@/hooks/useOrderFieldText';
import { answerKey } from '@/lib/order-form';
import { CommissionFieldError } from '../../CommissionFieldError';
import { OrderTypeChoices } from '../OrderTypeChoices';
import { OrderFieldControl } from '../OrderFieldControl';
import { OrderFieldHint } from '../OrderFieldHint';
import { OrderChoiceSection } from './OrderChoiceSection';

export function OrderChoicesPanel({
  form,
  labels,
  validation,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  validation: CommissionValidation;
}) {
  const { sections, openKey, open, toggle } = useOrderChoiceSections(
    form,
    labels,
  );
  const text = useOrderFieldText(labels);
  const { attempt } = validation;

  // A failed Continue opens the first question that still needs an answer.
  useEffect(() => {
    if (attempt === 0) return;
    const fieldOf = (section: (typeof sections)[number]) =>
      section.field ? answerKey(section.key) : 'commissionType';
    const invalid = sections.find((section) =>
      validation.hasError(fieldOf(section)),
    );
    if (!invalid) return;
    open(invalid.key);
    requestAnimationFrame(() => validation.focusField(fieldOf(invalid)));
    // Only on a new try, not on every answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  if (sections.length === 0) return null;

  return (
    <div className={`${CARD_CLASS} px-6 py-1`}>
      {sections.map((section) => {
        const { field } = section;
        const id = answerKey(field?.id ?? section.key);
        const limits = field ? text.limits(field) : null;
        const error = field ? validation.errorFor(id) : null;
        return (
          <OrderChoiceSection
            key={section.key}
            section={section}
            isOpen={openKey === section.key}
            hasError={Boolean(error)}
            onToggle={() => toggle(section.key)}
            role={
              !field || field.kind === 'SINGLE_CHOICE' ? 'radiogroup' : 'group'
            }
          >
            {field ? (
              <>
                {(field.help || limits) && (
                  <div className="space-y-1">
                    <OrderFieldHint field={field} />
                    {limits && (
                      <p className="nums text-[13px] text-text-2">{limits}</p>
                    )}
                  </div>
                )}
                <OrderFieldControl
                  field={field}
                  form={form}
                  labels={labels}
                  validation={validation}
                  columns={2}
                />
                <CommissionFieldError id={`${id}-error`} message={error} />
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <OrderTypeChoices form={form} labels={labels} />
                </div>
                <CommissionFieldError
                  id="commissionType-error"
                  message={validation.errorFor('commissionType')}
                />
              </>
            )}
          </OrderChoiceSection>
        );
      })}
      {form.pricing.isFormLoading && (
        <div aria-busy className="space-y-3 py-5">
          {[0, 1].map((row) => (
            <Skeleton key={row} className="h-12 w-full rounded-lg bg-sunken" />
          ))}
        </div>
      )}
    </div>
  );
}
