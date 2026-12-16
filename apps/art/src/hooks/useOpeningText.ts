'use client';

import { useTranslation } from '@hatohui/i18n';
import type { CommissionOpeningDto } from '@hatohui/models';
import { EMPTY_VALUE } from '@/constants/commission';

/** The words for an opening: its title and how and when it opens and closes. */
export function useOpeningText() {
  const { t, i18n } = useTranslation('art');

  const day = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString(i18n.language, {
          month: 'short',
          day: 'numeric',
        })
      : EMPTY_VALUE;

  const when = (iso: string | null) =>
    iso
      ? t('app.openings.dayAtTime', {
          date: day(iso),
          time: new Date(iso).toLocaleTimeString(i18n.language, {
            hour: 'numeric',
            minute: '2-digit',
          }),
        })
      : EMPTY_VALUE;

  return {
    day,
    when,

    title: (opening: CommissionOpeningDto) =>
      opening.postTitle?.trim() ||
      t('app.openings.untitled', {
        month: new Date(
          opening.openedAt ?? opening.scheduledAt ?? opening.createdAt,
        ).toLocaleDateString(i18n.language, { month: 'long' }),
      }),

    /** How an open or scheduled window will close. */
    closes: (opening: CommissionOpeningDto) => {
      const cap = opening.slotCap ?? 0;
      switch (opening.endMode) {
        case 'SLOT_CAP':
          return t('app.openings.closes.slots', { count: cap });
        case 'TIME_LIMIT':
          return t('app.openings.closes.time', {
            date: when(opening.closesAt),
          });
        case 'SLOT_CAP_OR_TIME':
          return t('app.openings.closes.either', {
            count: cap,
            date: when(opening.closesAt),
          });
        case 'INDEFINITE':
          return t('app.openings.closes.never');
        default:
          return t('app.openings.closes.manual');
      }
    },

    /** Why a window closed and what happened to the requests left waiting. */
    ended: (opening: CommissionOpeningDto) => {
      const reason =
        opening.closeReason === 'SLOTS'
          ? t('app.openings.ended.slots', { count: opening.slotCap ?? 0 })
          : opening.closeReason === 'TIME'
            ? t('app.openings.ended.time')
            : t('app.openings.ended.manual');
      return opening.declinedAtClose > 0
        ? `${reason} ${t('app.openings.ended.declined', {
            count: opening.declinedAtClose,
          })}`
        : reason;
    },

    /** "Slot cap · 5 of 5" for the past windows list. */
    summary: (opening: CommissionOpeningDto) => {
      const mode = t(`app.openings.modeShort.${opening.endMode}`);
      const slots = opening.slotCap
        ? t('app.openings.slotsOfCap', {
            taken: opening.slotsTaken,
            cap: opening.slotCap,
          })
        : t('app.openings.slotsCount', { count: opening.slotsTaken });
      return `${mode} · ${slots}`;
    },
  };
}
