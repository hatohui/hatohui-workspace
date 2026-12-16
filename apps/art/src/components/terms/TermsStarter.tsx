'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Checkbox, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import {
  newSectionId,
  parseStarterText,
  textDoc,
  type TermsSection,
} from '@/lib/terms';

const STARTER_KEYS = ['payment', 'refunds', 'usage', 'revisions'] as const;
type StarterKey = (typeof STARTER_KEYS)[number];

/** Ready-made sections in plain words, for an artist with no terms yet. */
export function TermsStarter({
  onStart,
}: {
  onStart: (sections: TermsSection[]) => void;
}) {
  const { t } = useTranslation('art');
  const [picked, setPicked] = useState<Set<StarterKey>>(
    () => new Set(STARTER_KEYS),
  );

  const build = (key: StarterKey): TermsSection => {
    return {
      id: newSectionId(),
      title: t(`app.terms.starter.${key}.title`),
      body: textDoc(parseStarterText(t(`app.terms.starter.${key}.body`))),
      enabled: true,
    };
  };

  return (
    <section
      aria-labelledby="terms-starter"
      className={cn(CARD_CLASS, 'max-w-xl space-y-4 p-5 sm:p-6')}
    >
      <div className="space-y-1">
        <h2 id="terms-starter" className="text-[20px] font-semibold">
          {t('app.terms.starter.title')}
        </h2>
        <p className="text-[15px] text-text-2">{t('app.terms.starter.body')}</p>
      </div>
      <ul className="divide-y divide-edge">
        {STARTER_KEYS.map((key) => (
          <li key={key}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 py-3">
              <Checkbox
                checked={picked.has(key)}
                onCheckedChange={(value) =>
                  setPicked((current) => {
                    const next = new Set(current);
                    if (value === true) next.add(key);
                    else next.delete(key);
                    return next;
                  })
                }
                className="mt-0.5 size-5"
              />
              <span>
                <span className="block text-[15px] font-medium">
                  {t(`app.terms.starter.${key}.title`)}
                </span>
                <span className="block text-[13px] text-text-2">
                  {t(`app.terms.starter.${key}.summary`)}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onStart([
              {
                id: newSectionId(),
                title: '',
                body: { type: 'doc', content: [] },
                enabled: true,
              },
            ])
          }
          className={OUTLINE_BUTTON_CLASS}
        >
          {t('app.terms.starter.blank')}
        </Button>
        <Button
          type="button"
          disabled={picked.size === 0}
          onClick={() =>
            onStart(STARTER_KEYS.filter((key) => picked.has(key)).map(build))
          }
          className={PRIMARY_BUTTON_CLASS}
        >
          <Check aria-hidden />
          {t('app.terms.starter.use', { count: picked.size })}
        </Button>
      </div>
    </section>
  );
}
