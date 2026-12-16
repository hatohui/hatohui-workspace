'use client';

import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { TermsVersionDto } from '@hatohui/models';
import { Button, Checkbox, RichTextView, Skeleton, cn } from '@hatohui/ui';
import { useOrderFieldLabel } from '@/hooks/useOrderFieldText';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import type { useCommissionForm } from '@/hooks/useCommissionForm';
import type { CommissionValidation } from '@/hooks/useCommissionValidation';
import { CommissionFieldError } from '../CommissionFieldError';
import { OrderCard } from './OrderCard';

const ERROR_ID = 'acceptTerms-error';

/** The artist's terms as the client reads and agrees to them. */
export function OrderTermsBlock({
  form,
  validation,
}: {
  form: ReturnType<typeof useCommissionForm>;
  validation: CommissionValidation;
}) {
  const { t } = useTranslation('art');
  const fieldLabel = useOrderFieldLabel();
  const format = useCommissionFormatters();
  const { terms } = form;
  const title = fieldLabel(form.layout.terms, t('commission.order.terms'));
  const error = validation.errorFor('acceptTerms');

  if (terms.isLoading) {
    return (
      <OrderCard title={title}>
        <div role="status" className="space-y-3">
          <span className="sr-only">
            {t('commission.order.termsCard.loading')}
          </span>
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-2/3" />
        </div>
      </OrderCard>
    );
  }

  if (terms.isError) {
    return (
      <OrderCard title={title}>
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="flex-1 text-[15px] text-text-2">
            {t('commission.order.termsCard.failed')}
          </p>
          <Button
            id="acceptTerms"
            variant="outline"
            className="min-h-11"
            onClick={terms.retry}
          >
            {t('commission.order.termsCard.tryAgain')}
          </Button>
        </div>
      </OrderCard>
    );
  }

  const version = terms.version;
  if (!version) return null;

  return (
    <OrderCard
      title={title}
      aside={
        <p className="nums text-[13px] text-text-2">
          {t('commission.order.termsCard.version', {
            number: version.number,
            date: format.shortDate(version.publishedAt),
          })}
        </p>
      }
    >
      {terms.changed && (
        <p
          role="alert"
          className="rounded-lg bg-tint-coral px-3 py-2.5 text-[14px] text-tint-coral-foreground"
        >
          {t('commission.order.termsCard.changed')}
        </p>
      )}
      <TermsAccordion key={version.id} version={version} />
      <div className="space-y-1 pt-1">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <Checkbox
            id="acceptTerms"
            checked={terms.isAccepted}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? ERROR_ID : undefined}
            onCheckedChange={(value) => {
              terms.setAccepted(value === true);
              validation.touch('acceptTerms');
            }}
            className="size-5"
          />
          {t('commission.order.termsCard.agree')}
        </label>
        <CommissionFieldError id={ERROR_ID} message={error} />
      </div>
    </OrderCard>
  );
}

function TermsAccordion({ version }: { version: TermsVersionDto }) {
  const baseId = useId();
  const sections = version.sections.filter((section) => section.enabled);
  const [open, setOpen] = useState<ReadonlySet<string>>(
    () => new Set(sections.slice(0, 1).map((section) => section.id)),
  );

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="divide-y divide-edge border-y border-edge">
      {sections.map((section) => {
        const isOpen = open.has(section.id);
        const panelId = `${baseId}-${section.id}`;
        return (
          <div key={section.id}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(section.id)}
                className={cn(
                  'flex min-h-12 w-full items-center justify-between gap-3 rounded-md text-left text-[15px] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                  isOpen && 'font-semibold',
                )}
              >
                {section.title}
                <ChevronDown
                  aria-hidden
                  className={cn(
                    'size-4 shrink-0 text-text-2 transition-transform motion-reduce:transition-none',
                    isOpen && 'rotate-180',
                  )}
                />
              </button>
            </h3>
            <div id={panelId} hidden={!isOpen} className="pb-4">
              <RichTextView
                value={section.body}
                className="text-[15px] text-text-2 [&_a]:text-accent-foreground [&_a]:underline"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
