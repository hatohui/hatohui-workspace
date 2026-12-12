import {
  OrderFormFieldKind,
  OrderFormSystemKey,
  PriceMode,
} from '@prisma/client';
import {
  DEFAULT_FORM_LABELS,
  DEFAULT_IDEA_MAX_LENGTH,
  DEFAULT_MAX_FILES,
} from '@/modules/order-forms/order-forms.constants';
import type {
  CommissionAddonPricingDto,
  CommissionOptionPricingDto,
  CommissionPricingDto,
} from '@/modules/commission-pricing/dto/commission-pricing.dto';
import type {
  SaveOrderFormChoiceDto,
  SaveOrderFormFieldDto,
} from '@/modules/order-forms/dto/order-form.dto';

function optionChoice(
  option: CommissionOptionPricingDto,
): SaveOrderFormChoiceDto {
  return {
    label: option.label,
    priceMode: option.priceMode,
    amount: option.minPrice,
    maxAmount: option.maxPrice,
  };
}

function addonChoice(addon: CommissionAddonPricingDto): SaveOrderFormChoiceDto {
  if (addon.priceMode === PriceMode.PERCENTAGE) {
    return {
      label: addon.label,
      priceMode: addon.priceMode,
      amount: addon.percent ?? 0,
    };
  }
  return {
    label: addon.label,
    priceMode: addon.priceMode,
    amount: addon.minPrice ?? 0,
    maxAmount: addon.maxPrice,
  };
}

function systemField(
  systemKey: OrderFormSystemKey,
  kind: OrderFormFieldKind,
  label: string,
  required: boolean,
  config: SaveOrderFormFieldDto['config'] = {},
): SaveOrderFormFieldDto {
  return { kind, systemKey, label, required, config };
}

/**
 * Today's fixed order form as builder questions, priced from the artist's
 * options, add-ons, rush fee and private fee. Every artist starts here.
 */
export function buildDefaultOrderForm(
  pricing: CommissionPricingDto,
  commissionTypeId: string | null,
): SaveOrderFormFieldDto[] {
  const options = pricing.options.filter(
    (option) => option.commissionTypeId === commissionTypeId,
  );
  const fields: SaveOrderFormFieldDto[] = [];

  if (options.length > 0) {
    fields.push({
      kind: OrderFormFieldKind.SINGLE_CHOICE,
      label: DEFAULT_FORM_LABELS.option,
      required: true,
      config: { display: 'CARDS' },
      choices: options.map(optionChoice),
    });
  }
  if (pricing.addons.length > 0) {
    fields.push({
      kind: OrderFormFieldKind.MULTI_CHOICE,
      label: DEFAULT_FORM_LABELS.addons,
      required: false,
      config: { display: 'CARDS' },
      choices: pricing.addons.map(addonChoice),
    });
  }

  const rush = pricing.rushFee?.enabled ? pricing.rushFee : null;
  fields.push(
    systemField(
      OrderFormSystemKey.IDEA,
      OrderFormFieldKind.LONG_TEXT,
      DEFAULT_FORM_LABELS.idea,
      true,
      { maxLength: DEFAULT_IDEA_MAX_LENGTH },
    ),
    systemField(
      OrderFormSystemKey.REFERENCES,
      OrderFormFieldKind.IMAGES,
      DEFAULT_FORM_LABELS.references,
      false,
      { maxFiles: DEFAULT_MAX_FILES },
    ),
    {
      kind: OrderFormFieldKind.DATE,
      label: DEFAULT_FORM_LABELS.deadline,
      required: false,
      config: rush
        ? { rushDays: rush.thresholdDays, rushAmount: rush.feeAmount }
        : {},
    },
    systemField(
      OrderFormSystemKey.GALLERY_CONSENT,
      OrderFormFieldKind.GALLERY_CONSENT,
      DEFAULT_FORM_LABELS.galleryConsent,
      false,
      pricing.privateFee ? { privateFee: pricing.privateFee } : {},
    ),
    systemField(
      OrderFormSystemKey.CONTACT,
      OrderFormFieldKind.CONTACT,
      DEFAULT_FORM_LABELS.contact,
      true,
    ),
    systemField(
      OrderFormSystemKey.TERMS,
      OrderFormFieldKind.TERMS,
      DEFAULT_FORM_LABELS.terms,
      true,
    ),
  );
  return fields;
}
