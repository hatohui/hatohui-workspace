'use client';

import type { ReactNode } from 'react';
import { useTranslation } from '@hatohui/i18n';
import { Popover, PopoverContent, PopoverTrigger, cn } from '@hatohui/ui';
import { POPOVER_CLASS } from '@/constants/ui';
import { QUESTION_STYLES, type QuestionStyle } from '@/lib/order-form-builder';
import { OrderFormStyleIcon } from './OrderFormStyleIcon';

/** Picks what kind of question to add. */
export function OrderFormKindMenu({
  trigger,
  open,
  onOpenChange,
  onPick,
  align = 'center',
}: {
  trigger: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (style: QuestionStyle) => void;
  align?: 'start' | 'center' | 'end';
}) {
  const { t } = useTranslation('art');
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align={align} className={cn(POPOVER_CLASS, 'w-56')}>
        <ul
          aria-label={t('app.orderForms.styles.label')}
          className="space-y-0.5"
        >
          {QUESTION_STYLES.map((style) => (
            <li key={style}>
              <button
                type="button"
                onClick={() => {
                  onPick(style);
                  onOpenChange(false);
                }}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-[15px] hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none"
              >
                <OrderFormStyleIcon style={style} />
                {t(`app.orderForms.styles.${style}`)}
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
