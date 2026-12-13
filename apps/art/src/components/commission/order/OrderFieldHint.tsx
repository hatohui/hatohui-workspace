import type { OrderFormFieldDto } from '@hatohui/models';

/** The artist's hint for a question, if any. */
export function OrderFieldHint({ field }: { field: OrderFormFieldDto }) {
  if (!field.help) return null;
  return <p className="text-[13px] text-text-2">{field.help}</p>;
}
