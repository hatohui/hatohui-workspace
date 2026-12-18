'use client';

import { useState, type ReactNode } from 'react';
import {
  Check,
  Download,
  Mail,
  Paintbrush,
  Pencil,
  XCircle,
} from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import type { CommissionPublicDetailDto } from '@hatohui/models';
import { Button, Spinner, cn, useToast } from '@hatohui/ui';
import {
  CARD_CLASS,
  OUTLINE_BUTTON_CLASS,
  PRIMARY_BUTTON_CLASS,
} from '@/constants/ui';
import type { AttachmentUploader } from '@/hooks/useAttachmentUpload';
import type { CommentInput } from '@/hooks/useCommentComposer';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import {
  canAgreeToQuote,
  inSentence,
  type ClientMoment,
} from '@/lib/client-order';
import { ClientChangesForm } from './ClientChangesForm';

const NIGHT_BUTTON_CLASS =
  'h-11 rounded-lg border-0 bg-night-foreground/10 px-5 text-[15px] font-semibold text-night-foreground shadow-none hover:bg-night-foreground/15 hover:text-night-foreground has-[>svg]:px-5';

/** What the client should know or do right now, at the top of the page. */
export function ClientOrderNow({
  commission,
  moment,
  upload,
  approvingId,
  onApprove,
  onAskChanges,
  onOpenQuote,
}: {
  commission: CommissionPublicDetailDto;
  moment: ClientMoment;
  upload: AttachmentUploader;
  approvingId: string | null;
  onApprove: (progressId: string) => Promise<unknown>;
  onAskChanges: (progressId: string, input: CommentInput) => Promise<unknown>;
  onOpenQuote: () => void;
}) {
  const { t, i18n } = useTranslation('art');
  const toast = useToast();
  const format = useCommissionFormatters();
  const [askingFor, setAskingFor] = useState<string | null>(null);
  const lower = (label: string) => inSentence(label, i18n.language);
  const approveWithToast = async (progressId: string) => {
    try {
      await onApprove(progressId);
    } catch {
      toast.error(t('orders.page.now.approveFailed'));
    }
  };
  const quoteButton = (
    <Button onClick={onOpenQuote} className={PRIMARY_BUTTON_CLASS}>
      <Mail aria-hidden />
      {t('orders.page.openQuote')}
    </Button>
  );

  switch (moment.kind) {
    case 'reading':
      return (
        <NoteCard
          icon={<Mail aria-hidden className="size-5" />}
          title={t('orders.page.now.reading')}
          body={t('orders.page.now.readingBody', {
            email: commission.clientEmail,
          })}
        />
      );
    case 'lockIn':
      return (
        <NightCard
          eyebrow={t('orders.page.now.yourTurn')}
          title={t('orders.page.now.lockIn')}
          body={
            canAgreeToQuote(commission)
              ? moment.deposit
                ? t('orders.page.now.lockInAgreeDeposit')
                : t('orders.page.now.lockInAgree')
              : moment.deposit
                ? t('orders.page.now.lockInDeposit')
                : t('orders.page.now.lockInReply')
          }
          actions={quoteButton}
        />
      );
    case 'review': {
      const { post, next } = moment;
      const title = post.title ?? t('orders.page.now.update');
      const approving = approvingId === post.id;
      return (
        <div className="space-y-4">
          <NightCard
            image={post.images[0] ?? null}
            eyebrow={t('orders.page.now.yourTurn')}
            title={t('orders.page.now.ready', { title: lower(title) })}
            body={
              next
                ? t('orders.page.now.readyBody', { next: lower(next.label) })
                : t('orders.page.now.readyBodyLast')
            }
            actions={
              <>
                <Button
                  disabled={approving}
                  onClick={() => void approveWithToast(post.id)}
                  className={PRIMARY_BUTTON_CLASS}
                >
                  {approving ? <Spinner /> : <Check aria-hidden />}
                  {approving
                    ? t('orders.approval.approving')
                    : t('orders.page.now.approve', { title: lower(title) })}
                </Button>
                <Button
                  disabled={approving}
                  aria-expanded={askingFor === post.id}
                  onClick={() => setAskingFor(post.id)}
                  className={NIGHT_BUTTON_CLASS}
                >
                  <Pencil aria-hidden />
                  {t('orders.page.now.askChanges')}
                </Button>
              </>
            }
          />
          {askingFor === post.id && (
            <ClientChangesForm
              artistName={commission.artistName}
              upload={upload}
              onClose={() => setAskingFor(null)}
              onSend={async (input) => {
                await onAskChanges(post.id, input);
                setAskingFor(null);
              }}
            />
          )}
        </div>
      );
    }
    case 'changes': {
      const { post } = moment;
      const title = post.title ?? t('orders.page.now.update');
      const approving = approvingId === post.id;
      return (
        <NoteCard
          icon={<Pencil aria-hidden className="size-5" />}
          title={t('orders.page.now.changes')}
          body={
            moment.request.body
              ? t('orders.page.now.changesBody', {
                  request: moment.request.body,
                })
              : t('orders.page.now.changesBodyPictures')
          }
          action={
            <Button
              variant="outline"
              disabled={approving}
              onClick={() => void approveWithToast(post.id)}
              className={OUTLINE_BUTTON_CLASS}
            >
              {approving ? <Spinner /> : <Check aria-hidden />}
              {approving
                ? t('orders.approval.approving')
                : t('orders.page.now.approveAsIs', { title: lower(title) })}
            </Button>
          }
        />
      );
    }
    case 'approved':
      return (
        <NoteCard
          icon={<Check aria-hidden className="size-5" />}
          title={
            moment.current
              ? t('orders.page.now.approved', {
                  title: moment.post.title ?? t('orders.page.now.update'),
                  stage: lower(moment.current.label),
                })
              : t('orders.page.now.approvedNoStage', {
                  title: moment.post.title ?? t('orders.page.now.update'),
                })
          }
          body={t('orders.page.now.seeItHere')}
        />
      );
    case 'working':
      return (
        <NoteCard
          icon={<Paintbrush aria-hidden className="size-5" />}
          title={
            moment.current
              ? t('orders.page.now.working', {
                  stage: lower(moment.current.label),
                })
              : t('orders.page.now.startingSoon')
          }
          body={t('orders.page.now.seeItHere')}
        />
      );
    case 'paymentDue':
      return (
        <NightCard
          eyebrow={t('orders.page.now.yourTurn')}
          title={t('orders.page.now.paymentDue', {
            amount: format.money(
              moment.payment.amount,
              commission.plan?.currency ?? commission.currency,
            ),
          })}
          body={t('orders.page.now.paymentDueBody')}
          actions={quoteButton}
        />
      );
    case 'finalDue':
      return (
        <NightCard
          image={moment.image}
          eyebrow={t('orders.page.now.yourTurn')}
          title={t('orders.page.now.finished')}
          body={t('orders.page.now.finishedBody')}
          actions={quoteButton}
        />
      );
    case 'delivered':
      return (
        <NightCard
          image={moment.images[0] ?? null}
          eyebrow={t('orders.page.now.deliveredOn', {
            date: format.shortDate(moment.at),
          })}
          title={t('orders.page.now.delivered')}
          body={t('orders.page.now.deliveredBody', {
            name: commission.clientName,
          })}
          actions={
            moment.images.length > 0 && (
              <Button asChild className={PRIMARY_BUTTON_CLASS}>
                <a href={moment.images[0]} target="_blank" rel="noreferrer">
                  <Download aria-hidden />
                  {t('orders.page.now.download')}
                </a>
              </Button>
            )
          }
        />
      );
    case 'closed':
      return (
        <NoteCard
          icon={<XCircle aria-hidden className="size-5" />}
          title={t(`orders.page.now.closed.${commission.status}`, {
            defaultValue: t('orders.page.now.closed.CANCELLED'),
          })}
          body={t('orders.page.now.closedBody')}
        />
      );
  }
}

function NightCard({
  image,
  eyebrow,
  title,
  body,
  actions,
}: {
  image?: string | null;
  eyebrow: string;
  title: string;
  body: string;
  actions?: ReactNode;
}) {
  const span = image ? 'sm:col-span-1 sm:col-start-2' : '';
  return (
    <section
      aria-labelledby="client-now-title"
      className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 rounded-xl bg-night px-5 py-5 text-night-foreground sm:gap-x-6 sm:px-6 sm:py-6"
    >
      {image && (
        <img
          src={image}
          alt=""
          className="aspect-[3/4] w-[72px] rounded-lg object-cover sm:row-span-3 sm:w-[120px] sm:self-start"
        />
      )}
      <div className={cn('self-center sm:self-start', !image && 'col-span-2')}>
        <p className="text-[13px] font-semibold tracking-[0.06em] text-night-accent uppercase">
          {eyebrow}
        </p>
        <h2
          id="client-now-title"
          className="nums mt-1.5 text-xl leading-snug font-semibold sm:text-[22px]"
        >
          {title}
        </h2>
      </div>
      <p
        className={cn(
          'col-span-2 mt-4 text-[15px] leading-relaxed text-night-muted sm:mt-2',
          span,
        )}
      >
        {body}
      </p>
      {actions && (
        <div
          className={cn(
            'col-span-2 mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap max-sm:[&>*]:w-full',
            span,
          )}
        >
          {actions}
        </div>
      )}
    </section>
  );
}

function NoteCard({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="client-now-title"
      className={cn(CARD_CLASS, 'flex gap-4 px-5 py-5 sm:px-6 sm:py-6')}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-tint-coral text-tint-coral-foreground">
        {icon}
      </span>
      <div className="min-w-0 space-y-1 pt-0.5">
        <h2
          id="client-now-title"
          className="text-[19px] leading-snug font-semibold"
        >
          {title}
        </h2>
        <p className="line-clamp-4 text-[15px] leading-relaxed break-words text-text-2">
          {body}
        </p>
        {action && <div className="pt-3">{action}</div>}
      </div>
    </section>
  );
}
