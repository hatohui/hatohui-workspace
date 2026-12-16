'use client';

import { useState } from 'react';
import { Check, ChevronRight, Info } from 'lucide-react';
import { useTranslation } from '@hatohui/i18n';
import {
  useArtistTermsVersion,
  type CommissionTermsDto,
} from '@hatohui/models';
import {
  Button,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Skeleton,
} from '@hatohui/ui';
import { useCommissionFormatters } from '@/hooks/useCommissionFormatters';
import { fromDto } from '@/lib/terms';
import { TermsSections } from './TermsDocument';

type Viewer = { kind: 'client' } | { kind: 'artist'; clientName: string };

/** A "Terms · Version N >" row that opens the version the order keeps. */
export function TermsAgreedRow({
  terms,
  viewer,
}: {
  terms: CommissionTermsDto;
  viewer: Viewer;
}) {
  const { t } = useTranslation('art');
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-4 rounded-lg px-2 text-[15px] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="text-text-2">{t('termsAgreed.label')}</span>
        <span className="nums flex items-center gap-1 font-semibold text-accent-foreground">
          {t('termsAgreed.version', { number: terms.number })}
          <ChevronRight aria-hidden className="size-4" />
        </span>
      </button>
      <TermsAgreedSheet
        terms={terms}
        viewer={viewer}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

function TermsAgreedSheet({
  terms,
  viewer,
  open,
  onOpenChange,
}: {
  terms: CommissionTermsDto;
  viewer: Viewer;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation('art');
  const format = useCommissionFormatters();
  const query = useArtistTermsVersion(terms.versionId, {
    query: { enabled: open },
  });
  const version = query.data?.data ?? null;
  const date = terms.acceptedAt ? format.dateTime(terms.acceptedAt) : null;
  const agreedLine = !date
    ? t('termsAgreed.versionOnly', { number: terms.number })
    : viewer.kind === 'client'
      ? t('termsAgreed.youAgreed', { number: terms.number, date })
      : t('termsAgreed.clientAgreed', {
          number: terms.number,
          name: viewer.clientName,
          date,
        });
  const replaced = version?.replacedAt
    ? viewer.kind === 'client'
      ? t('termsAgreed.replacedClient', {
          artist: version.artistName,
          date: format.shortDate(version.replacedAt),
        })
      : t('termsAgreed.replacedArtist', {
          date: format.shortDate(version.replacedAt),
        })
    : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        closeLabel={t('termsAgreed.close')}
        className="bg-surface sm:max-w-lg"
      >
        <SheetHeader className="border-none pb-2">
          <SheetTitle>
            {viewer.kind === 'client'
              ? t('termsAgreed.clientTitle')
              : t('termsAgreed.artistTitle')}
          </SheetTitle>
          <p className="nums flex items-start gap-2 text-[15px]">
            <Check
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-accent-foreground"
            />
            {agreedLine}
          </p>
        </SheetHeader>
        <SheetBody className="pt-2">
          {replaced && (
            <p className="flex items-start gap-2 rounded-lg bg-sunken px-3 py-2.5 text-[14px] text-text-2">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
              {replaced}
            </p>
          )}
          {query.isPending ? (
            <div role="status" className="space-y-5">
              <span className="sr-only">
                {t('commission.order.termsCard.loading')}
              </span>
              {[0, 1, 2].map((key) => (
                <div key={key} className="space-y-2">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
              ))}
            </div>
          ) : version ? (
            <TermsSections sections={fromDto(version.sections)} />
          ) : (
            <div role="alert" className="space-y-3">
              <p className="text-[15px] text-text-2">
                {t('termsAgreed.failed')}
              </p>
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => void query.refetch()}
              >
                {t('termsAgreed.tryAgain')}
              </Button>
            </div>
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
