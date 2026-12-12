'use client';

import { useTranslation } from '@hatohui/i18n';
import { EMAIL_CONTACT_PLATFORM } from '@/constants/commission';
import { tiptapToPlainText } from '@/lib/tiptap';
import type { useCommissionForm } from './useCommissionForm';
import type { useCommissionPriceLabels } from './useCommissionPriceLabels';

type Form = ReturnType<typeof useCommissionForm>;
type Labels = ReturnType<typeof useCommissionPriceLabels>;

export interface OrderReviewRow {
  key: string;
  label: string;
  value: string;
}

export function useOrderReview(form: Form, labels: Labels) {
  const { t, i18n } = useTranslation('art');
  const { state, pricing } = form;
  const none = t('commission.order.none');
  const type = pricing.types.find((row) => row.id === state.commissionTypeId);
  const addons = pricing.addons
    .filter((addon) => state.addonKeys.includes(addon.key))
    .map((addon) => addon.label);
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

  const choices: OrderReviewRow[] = [
    {
      key: 'type',
      label: t('commission.order.rows.type'),
      value: type ? labels.typeName(type) : none,
    },
    ...(pricing.optionsForType.length > 1
      ? [
          {
            key: 'option',
            label: t('commission.order.rows.option'),
            value: pricing.selectedOption?.label ?? none,
          },
        ]
      : []),
    ...(pricing.addons.length > 0
      ? [
          {
            key: 'addons',
            label: t('commission.order.rows.addons'),
            value: addons.join(', ') || none,
          },
        ]
      : []),
  ];

  const ideaRow: OrderReviewRow = {
    key: 'idea',
    label: t('commission.order.rows.idea'),
    value: ideaText || none,
  };

  const referencesRow: OrderReviewRow = {
    key: 'references',
    label: t('commission.order.rows.references'),
    value: references.join(' · ') || none,
  };

  const details: OrderReviewRow[] = [
    {
      key: 'neededBy',
      label: t('commission.order.rows.neededBy'),
      value: state.deadline
        ? new Date(`${state.deadline}T00:00:00`).toLocaleDateString(
            i18n.language,
            { weekday: 'short', month: 'short', day: 'numeric' },
          )
        : t('commission.order.noRush'),
    },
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
      referencesRow,
    ],
    hasReferences: form.files.length + state.referenceLinks.length > 0,
    phoneChoices: [...choices, ideaRow],
    phoneDetails: [referencesRow, ...details],
  };
}
