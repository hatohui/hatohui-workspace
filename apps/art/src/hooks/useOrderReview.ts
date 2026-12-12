'use client';

import { useTranslation } from '@hatohui/i18n';
import type { OrderFormFieldDto } from '@hatohui/models';
import { EMAIL_CONTACT_PLATFORM } from '@/constants/commission';
import { tiptapToPlainText } from '@/lib/tiptap';
import type { useCommissionForm } from './useCommissionForm';
import type { useCommissionPriceLabels } from './useCommissionPriceLabels';
import { useOrderFieldText } from './useOrderFieldText';

type Form = ReturnType<typeof useCommissionForm>;
type Labels = ReturnType<typeof useCommissionPriceLabels>;

export interface OrderReviewRow {
  key: string;
  label: string;
  value: string;
}

export function useOrderReview(form: Form, labels: Labels) {
  const { t } = useTranslation('art');
  const text = useOrderFieldText(labels);
  const { state, pricing, layout } = form;
  const none = t('commission.order.none');
  const type = pricing.types.find((row) => row.id === state.commissionTypeId);
  const references = [
    form.files.length > 0 &&
      t('commission.order.images', { count: form.files.length }),
    state.referenceLinks.length > 0 &&
      t('commission.order.links', { count: state.referenceLinks.length }),
  ].filter(Boolean);
  const name =
    form.signedInIdentity?.displayName ??
    state.matchedIdentity?.displayName ??
    state.clientName.trim();
  const contact = [
    name,
    state.clientEmail.trim(),
    state.contactPlatform !== EMAIL_CONTACT_PLATFORM &&
      `${state.contactPlatform} ${state.contactValue.trim()}`,
  ].filter(Boolean);

  const ideaText = tiptapToPlainText(state.idea);
  const answerRow = (field: OrderFormFieldDto): OrderReviewRow => ({
    key: field.id,
    label: text.label(field),
    value: text.answer(field, state.answers[field.id]) ?? none,
  });

  const choices: OrderReviewRow[] = [
    ...(pricing.needsType
      ? [
          {
            key: 'type',
            label: t('commission.order.rows.type'),
            value: type ? labels.typeName(type) : none,
          },
        ]
      : []),
    ...layout.priced.map(answerRow),
  ];

  const ideaRow: OrderReviewRow = {
    key: 'idea',
    label: layout.idea
      ? text.label(layout.idea)
      : t('commission.order.rows.idea'),
    value: ideaText || none,
  };
  const questionRows = layout.questions.map(answerRow);

  const referencesRow: OrderReviewRow = {
    key: 'references',
    label: layout.references
      ? text.label(layout.references)
      : t('commission.order.rows.references'),
    value: references.join(' · ') || none,
  };

  const details: OrderReviewRow[] = [
    ...(layout.deadline
      ? [
          {
            key: 'neededBy',
            label: t('commission.order.rows.neededBy'),
            value: state.deadline
              ? text.date(state.deadline)
              : t('commission.order.noRush'),
          },
        ]
      : []),
    ...layout.dates.map(answerRow),
    {
      key: 'visibility',
      label: t('commission.order.rows.visibility'),
      value: [
        state.isPublic
          ? t('commission.order.shownInQueue')
          : t('commission.order.hiddenFromQueue'),
        pricing.allowGalleryPost
          ? t('commission.order.okToPost')
          : t('commission.order.keptPrivate'),
      ].join(' · '),
    },
    {
      key: 'contact',
      label: t('commission.order.rows.contact'),
      value: contact.join(' · ') || none,
    },
  ];

  return {
    choices,
    details,
    idea: [
      {
        ...ideaRow,
        label: t('commission.order.rows.description'),
        value: ideaText
          ? t('commission.order.quoted', { text: ideaText })
          : none,
      },
      ...questionRows,
      referencesRow,
    ],
    hasReferences: form.files.length + state.referenceLinks.length > 0,
    phoneChoices: [...choices, ideaRow, ...questionRows],
    phoneDetails: [referencesRow, ...details],
  };
}
