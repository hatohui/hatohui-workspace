'use client';

import { CARD_CLASS } from '@/constants/ui';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import { useOrderChoiceSections } from '@/hooks/useOrderChoiceSections';
import { OrderTypeChoices } from '../OrderTypeChoices';
import { OrderOptionChoices } from '../OrderOptionChoices';
import { OrderAddonChoices } from '../OrderAddonChoices';
import { OrderChoiceSection } from './OrderChoiceSection';

export function OrderChoicesPanel({
  form,
  labels,
}: {
  form: ReturnType<typeof useCommissionForm>;
  labels: ReturnType<typeof useCommissionPriceLabels>;
}) {
  const { sections, openKey, toggle } = useOrderChoiceSections(form, labels);

  if (sections.length === 0) return null;

  return (
    <div className={`${CARD_CLASS} px-6 py-1`}>
      {sections.map((section) => (
        <OrderChoiceSection
          key={section.key}
          section={section}
          isOpen={openKey === section.key}
          onToggle={() => toggle(section.key)}
          role={section.key === 'addons' ? 'group' : 'radiogroup'}
        >
          {section.key === 'type' && (
            <OrderTypeChoices form={form} labels={labels} />
          )}
          {section.key === 'option' && (
            <OrderOptionChoices form={form} labels={labels} />
          )}
          {section.key === 'addons' && (
            <OrderAddonChoices form={form} labels={labels} />
          )}
        </OrderChoiceSection>
      ))}
    </div>
  );
}
