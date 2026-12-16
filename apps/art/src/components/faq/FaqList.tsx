'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { FaqItemDto } from '@hatohui/models';
import { Button, cn } from '@hatohui/ui';
import { CARD_CLASS, PRIMARY_BUTTON_CLASS } from '@/constants/ui';
import { COMMISSION_ROUTE } from '@/constants/navigation';
import { FaqItem } from './FaqItem';

function RequestButton({ className }: { className?: string }) {
  const { t } = useTranslation('art');
  return (
    <Button asChild className={cn(PRIMARY_BUTTON_CLASS, className)}>
      <Link href={COMMISSION_ROUTE}>
        {t('landing.commission')}
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </Button>
  );
}

export function FaqList({ items }: { items: FaqItemDto[] }) {
  const { t } = useTranslation('art');

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <h1 className="font-serif text-4xl leading-tight lg:text-5xl">
          {t('faq.title')}
        </h1>
        <RequestButton className="mt-6 hidden lg:inline-flex" />
      </div>
      {items.length === 0 ? (
        <p
          className={cn(CARD_CLASS, 'mt-6 p-6 text-[15px] text-text-2 lg:mt-0')}
        >
          {t('faq.empty')}
        </p>
      ) : (
        <div className="mt-6 space-y-2 lg:mt-0">
          {items.map((item, index) => (
            <FaqItem
              key={`${index}-${item.question}`}
              question={item.question}
              answer={item.answer}
              defaultOpen={index === 0}
            />
          ))}
        </div>
      )}
      <RequestButton className="mt-6 w-full lg:hidden" />
    </div>
  );
}
