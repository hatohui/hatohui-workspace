'use client';

import { useTranslation } from '@hatohui/i18n';
import type { CommissionDto, OrderAnswerChoiceDto } from '@hatohui/models';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';

/** The client's answers to the order form, with the prices they saw. */
export function CommissionAnswers({
  commission,
}: {
  commission: CommissionDto;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const { answers, currency } = commission;

  if (answers.length === 0) return null;

  const choicePrice = (choice: OrderAnswerChoiceDto) => {
    if (choice.priceMode === 'PERCENTAGE')
      return choice.amount ? `+${choice.amount}%` : null;
    if (choice.priceMode === 'RANGE')
      return format.range(choice.amount, choice.maxAmount, currency);
    if (choice.priceMode === 'STARTING_FROM')
      return t('commission.form.estimateFrom', {
        price: format.money(choice.amount, currency),
      });
    return choice.amount ? format.money(choice.amount, currency) : null;
  };

  const valueOf = (answer: CommissionDto['answers'][number]) => {
    if (answer.choices.length > 0) {
      return answer.choices
        .map((choice) =>
          [choice.label, choicePrice(choice)].filter(Boolean).join(' · '),
        )
        .join(', ');
    }
    if (answer.number != null) {
      return answer.unitAmount
        ? `${answer.number} · ${format.money(answer.unitAmount * answer.number, currency)}`
        : String(answer.number);
    }
    if (answer.date) {
      const date = format.date(answer.date);
      return answer.rushAmount
        ? `${date} · ${t('commission.order.rushFee')} ${format.money(answer.rushAmount, currency)}`
        : date;
    }
    return answer.text ?? '';
  };

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{t('commission.order.answers')}</h2>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-[15px] sm:grid-cols-[12rem_minmax(0,1fr)]">
        {answers.map((answer) => (
          <div key={answer.fieldId} className="contents">
            <dt className="text-text-2">{answer.label}</dt>
            <dd className="nums mb-1.5 break-words whitespace-pre-line sm:mb-0">
              {valueOf(answer)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
