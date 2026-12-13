'use client';

import { useTranslation } from '@hatohui/i18n';
import type { OrderFormFieldDto } from '@hatohui/models';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn,
} from '@hatohui/ui';
import type { useCommissionPriceLabels } from '@/hooks/useCommissionPriceLabels';
import type { FormAnswer } from '@/lib/order-form';
import { OrderChoiceRow } from './OrderChoiceRow';
import { OrderPictureChoice } from './OrderPictureChoice';

export function OrderFieldChoices({
  id,
  field,
  answer,
  labels,
  invalid,
  columns,
  onChange,
}: {
  id: string;
  field: OrderFormFieldDto;
  answer: FormAnswer | undefined;
  labels: ReturnType<typeof useCommissionPriceLabels>;
  invalid: boolean;
  columns: 1 | 2;
  onChange: (answer: FormAnswer) => void;
}) {
  const { t } = useTranslation('art');
  const picked = answer?.choiceIds ?? [];
  const isMulti = field.kind !== 'SINGLE_CHOICE';
  const type = isMulti ? 'checkbox' : 'radio';
  const name = `field-${field.id}`;
  const pick = (choiceId: string, checked: boolean) =>
    onChange({
      choiceIds: !isMulti
        ? [choiceId]
        : checked
          ? [...picked, choiceId]
          : picked.filter((pickedId) => pickedId !== choiceId),
    });

  if (field.kind === 'CHECKBOX') {
    const choice = field.choices[0];
    return (
      <OrderChoiceRow
        id={id}
        type="checkbox"
        name={name}
        checked={picked.length > 0}
        label={choice?.label || field.label}
        price={choice ? labels.choicePrice(choice) : null}
        onChange={(checked) =>
          onChange({ choiceIds: checked && choice ? [choice.id] : [] })
        }
      />
    );
  }

  if (field.config.display === 'DROPDOWN' && !isMulti) {
    return (
      <Select
        value={picked[0] ?? ''}
        onValueChange={(value) => pick(value, true)}
      >
        <SelectTrigger
          id={id}
          aria-invalid={invalid || undefined}
          className="h-12 w-full bg-field text-[15px]"
        >
          <SelectValue placeholder={t('commission.order.pickOne')} />
        </SelectTrigger>
        <SelectContent>
          {field.choices.map((choice) => {
            const price = labels.choicePrice(choice);
            return (
              <SelectItem key={choice.id} value={choice.id}>
                {price ? `${choice.label} · ${price}` : choice.label}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    );
  }

  const showPictures =
    field.config.display === 'PICTURES' ||
    (!field.config.display && field.choices.some((choice) => choice.imageUrl));
  if (showPictures) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {field.choices.map((choice, index) => (
          <OrderPictureChoice
            key={choice.id}
            id={index === 0 ? id : undefined}
            type={type}
            name={name}
            checked={picked.includes(choice.id)}
            label={choice.label}
            price={labels.choicePrice(choice)}
            imageUrl={choice.imageUrl}
            onChange={(checked) => pick(choice.id, checked)}
          />
        ))}
      </div>
    );
  }

  return (
    <div className={cn(columns === 2 ? 'grid grid-cols-2 gap-3' : 'space-y-3')}>
      {field.choices.map((choice, index) => (
        <OrderChoiceRow
          key={choice.id}
          id={index === 0 ? id : undefined}
          type={type}
          name={name}
          checked={picked.includes(choice.id)}
          label={choice.label}
          price={labels.choicePrice(choice)}
          onChange={(checked) => pick(choice.id, checked)}
        />
      ))}
    </div>
  );
}
