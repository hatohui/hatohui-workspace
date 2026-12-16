import type { OrderFormRecord } from '@/modules/order-forms/services/order-forms.service';
import type {
  OrderFormDto,
  OrderFormFieldConfigDto,
} from '@/modules/order-forms/dto/order-form.dto';

export function toOrderFormDto(form: OrderFormRecord): OrderFormDto {
  return {
    id: form.id,
    artistId: form.artistId,
    commissionTypeId: form.commissionTypeId,
    status: form.status,
    version: form.version,
    publishedAt: form.publishedAt?.toISOString() ?? null,
    updatedAt: form.updatedAt.toISOString(),
    basePrice: form.basePrice,
    exampleTag: form.exampleTag,
    examplesHidden: form.examplesHidden,
    fields: form.fields.map((field) => ({
      id: field.id,
      kind: field.kind,
      systemKey: field.systemKey,
      label: field.label,
      help: field.help,
      required: field.required,
      config: (field.config ?? {}) as OrderFormFieldConfigDto,
      choices: field.choices.map((choice) => ({
        id: choice.id,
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

/** The questions and prices alone, to tell whether two forms differ. */
export function formContent(form: OrderFormRecord): string {
  return JSON.stringify([
    form.basePrice,
    form.exampleTag,
    form.examplesHidden,
    ...form.fields.map((field) => [
      field.kind,
      field.systemKey,
      field.label,
      field.help,
      field.required,
      field.config,
      field.choices.map((choice) => [
        choice.label,
        choice.imageUrl,
        choice.exampleTag,
        choice.priceMode,
        choice.amount,
        choice.maxAmount,
      ]),
    ]),
  ]);
}
