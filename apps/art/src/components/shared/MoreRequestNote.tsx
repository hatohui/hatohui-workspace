'use client';

import { useId, useState, type Ref } from 'react';
import { Check, Layers } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import { Button, Textarea, cn } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from '@/constants/ui';

export const MORE_REQUEST_MESSAGE_MAX = 500;

type Phase = 'idle' | 'writing' | 'sending' | 'failed';

/** Asks the artist for more pieces. Creates no order. */
export function MoreRequestNote({
  title,
  sent,
  onSend,
  headingRef,
  className,
}: {
  title?: string;
  sent: boolean;
  onSend: (message: string) => Promise<void>;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
}) {
  const { t } = useTranslation('art');
  const headingId = useId();
  const messageId = useId();
  const [phase, setPhase] = useState<Phase>('idle');
  const [message, setMessage] = useState('');

  if (sent) {
    return (
      <section
        role="status"
        aria-labelledby={headingId}
        className={cn(CARD_CLASS, 'flex gap-3 p-5', className)}
      >
        <Check
          aria-hidden
          className="mt-0.5 size-5 shrink-0 text-accent-foreground"
        />
        <div>
          <h2
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="text-[15px] font-semibold focus:outline-none"
          >
            {t('moreRequest.sentTitle')}
          </h2>
          <p className="text-[15px] text-text-2">{t('moreRequest.sentBody')}</p>
        </div>
      </section>
    );
  }

  const send = async () => {
    setPhase('sending');
    try {
      await onSend(message.trim());
    } catch {
      setPhase('failed');
    }
  };

  return (
    <section
      aria-labelledby={headingId}
      className={cn(CARD_CLASS, 'flex gap-3 p-5', className)}
    >
      <Layers
        aria-hidden
        className="mt-0.5 size-5 shrink-0 text-accent-foreground"
      />
      <div className="min-w-0 flex-1 space-y-3">
        <div>
          {title && (
            <h2
              id={headingId}
              ref={headingRef}
              tabIndex={-1}
              className="text-[15px] font-semibold focus:outline-none"
            >
              {title}
            </h2>
          )}
          <p
            id={title ? undefined : headingId}
            className={cn('text-[15px]', title && 'text-text-2')}
          >
            {t('moreRequest.body')}
          </p>
        </div>

        {phase === 'idle' ? (
          <Button
            type="button"
            variant="outline"
            className={OUTLINE_BUTTON_CLASS}
            onClick={() => setPhase('writing')}
          >
            {t('moreRequest.open')}
          </Button>
        ) : (
          // Plain buttons, since this can sit inside the order form.
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor={messageId} className="text-[15px] font-medium">
                {t('moreRequest.messageLabel')}{' '}
                <span className="font-normal text-text-2">
                  {t('moreRequest.optional')}
                </span>
              </label>
              <Textarea
                id={messageId}
                value={message}
                maxLength={MORE_REQUEST_MESSAGE_MAX}
                rows={3}
                placeholder={t('moreRequest.messagePlaceholder')}
                onChange={(event) => setMessage(event.target.value)}
                className="bg-field"
              />
            </div>
            {phase === 'failed' && (
              <p role="alert" className="text-[14px] text-destructive">
                {t('moreRequest.failed')}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={phase === 'sending'}
                className={PRIMARY_BUTTON_CLASS}
                onClick={() => void send()}
              >
                {phase === 'sending'
                  ? t('moreRequest.sending')
                  : phase === 'failed'
                    ? t('moreRequest.tryAgain')
                    : t('moreRequest.send')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={phase === 'sending'}
                className={QUIET_BUTTON_CLASS}
                onClick={() => setPhase('idle')}
              >
                {t('moreRequest.cancel')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
