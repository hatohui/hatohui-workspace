'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSONContent } from '@tiptap/react';
import {
  ApiError,
  useCurrentArtistTerms,
  useMyCommissionIdentity,
  useMyUnconfirmedLimit,
  useRequestMorePieces,
  useSubmitCommission,
  type CommissionIdentityDto,
} from '@hatohui/models';
import { useAuth, useImageUpload } from '@hatohui/libs';
import { isTiptapDocEmpty } from '@/lib/tiptap';
import {
  EMAIL_CONTACT_PLATFORM,
  COMMISSION_MIN_DEADLINE_DAYS,
  EMPTY_COMMISSION_IDEA,
  LEADING_AT_PATTERN,
} from '@/constants/commission';
import {
  buildAnswers,
  daysUntil,
  type FormAnswer,
  type FormAnswers,
} from '@/lib/order-form';
import { useCommissionPricingEstimate } from './useCommissionPricingEstimate';
import { useIdentityMatch } from './useIdentityMatch';
import { useOrderFormSchema } from './useOrderFormSchema';
import { useOrderFormEstimate } from './useOrderFormEstimate';

export interface CommissionFormState {
  idea: JSONContent;
  deadline: string;
  commissionTypeId: string;
  answers: FormAnswers;
  clientName: string;
  clientEmail: string;
  matchedIdentity: CommissionIdentityDto | null;
  declinedProfileIds: string[];
  contactPlatform: string;
  contactValue: string;
  isNewContact: boolean;
  isPublic: boolean;
  allowGalleryPost: boolean | null;
  /** The terms version the client ticked; a newer version needs a new tick */
  acceptedTermsVersionId: string | null;
  referenceLinks: string[];
}

const INITIAL_STATE: CommissionFormState = {
  idea: EMPTY_COMMISSION_IDEA,
  deadline: '',
  commissionTypeId: '',
  answers: {},
  clientName: '',
  clientEmail: '',
  matchedIdentity: null,
  declinedProfileIds: [],
  contactPlatform: EMAIL_CONTACT_PLATFORM,
  contactValue: '',
  isNewContact: false,
  isPublic: true,
  allowGalleryPost: null,
  acceptedTermsVersionId: null,
  referenceLinks: [],
};

const DRAFT_STORAGE_KEY = 'hatohui:art:commission-draft';
const UNCONFIRMED_LIMIT_CODE = 'UNCONFIRMED_LIMIT';

function hasDraftContent(state: CommissionFormState): boolean {
  return (
    !isTiptapDocEmpty(state.idea) ||
    Boolean(
      state.deadline ||
      state.commissionTypeId ||
      Object.keys(state.answers).length > 0 ||
      state.referenceLinks.length > 0 ||
      state.clientName.trim() ||
      state.clientEmail.trim() ||
      state.matchedIdentity ||
      state.contactValue.trim(),
    )
  );
}

function earliestDeadline(): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + COMMISSION_MIN_DEADLINE_DAYS);
  return date;
}

function contactHandleOf(state: CommissionFormState): string {
  if (state.contactPlatform === EMAIL_CONTACT_PLATFORM) return '';
  return state.contactValue.trim().replace(LEADING_AT_PATTERN, '');
}

function loadDraft(): CommissionFormState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CommissionFormState>;
    const draft: CommissionFormState = {
      ...INITIAL_STATE,
      ...parsed,
      answers: parsed.answers ?? {},
      contactPlatform: parsed.contactPlatform || EMAIL_CONTACT_PLATFORM,
    };
    return hasDraftContent(draft) ? draft : null;
  } catch {
    return null;
  }
}

export function useCommissionForm(artistId: string) {
  const [initialDraft] = useState(loadDraft);
  const [state, setState] = useState<CommissionFormState>(
    initialDraft ?? INITIAL_STATE,
  );
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<{
    accessCode: string;
    publicCode: string;
  } | null>(null);
  const [isDraftRestored, setIsDraftRestored] = useState(initialDraft !== null);
  const [hasSubmitError, setHasSubmitError] = useState(false);
  const [termsChanged, setTermsChanged] = useState(false);
  // How many requests the server said were waiting when it refused a send.
  const [refusedAt, setRefusedAt] = useState<number | null>(null);
  const [moreSent, setMoreSent] = useState(false);
  const moreHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (isSubmitted) return;
    if (!hasDraftContent(state)) {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state));
  }, [state, isSubmitted]);

  const { user, isLoading: isAuthLoading } = useAuth();
  const { data: mine } = useMyCommissionIdentity({
    query: { enabled: Boolean(user) },
  });
  const myIdentity = mine?.data.identity ?? null;
  const submitCommission = useSubmitCommission();
  const requestMore = useRequestMorePieces();
  const limitQuery = useMyUnconfirmedLimit(
    { artistId },
    { query: { enabled: Boolean(user) } },
  );
  const { uploadImage, isUploading } = useImageUpload();
  const catalog = useCommissionPricingEstimate(
    artistId,
    state.commissionTypeId || undefined,
    undefined,
    [],
    undefined,
    state.allowGalleryPost,
  );
  const needsType = catalog.types.length > 0;
  const schema = useOrderFormSchema(
    artistId,
    state.commissionTypeId,
    !catalog.isLoading && (!needsType || Boolean(state.commissionTypeId)),
    catalog.types.map((type) => type.id),
  );
  const { layout } = schema;
  const termsQuery = useCurrentArtistTerms(
    {
      artistId,
      commissionTypeId: state.commissionTypeId || undefined,
    },
    {
      query: {
        enabled:
          !catalog.isLoading && (!needsType || Boolean(state.commissionTypeId)),
      },
    },
  );
  const termsVersion = termsQuery.data?.data.version ?? null;
  const terms = {
    version: termsVersion,
    isLoading: termsQuery.isPending,
    isError: termsQuery.isError && !termsQuery.data,
    retry: () => void termsQuery.refetch(),
    isAccepted:
      termsVersion !== null && state.acceptedTermsVersionId === termsVersion.id,
    changed: termsChanged,
    setAccepted: (accepted: boolean) => {
      setTermsChanged(false);
      setIsDraftRestored(false);
      setState((prev) => ({
        ...prev,
        acceptedTermsVersionId:
          accepted && termsVersion ? termsVersion.id : null,
      }));
    },
  };
  const answers = useMemo(
    () => buildAnswers(layout, state.answers, state.deadline),
    [layout, state.answers, state.deadline],
  );
  const estimate = useOrderFormEstimate(
    artistId,
    layout.form?.id ?? null,
    answers,
    catalog.allowGalleryPost,
  );
  const rushConfig = layout.deadline?.config;
  const rush =
    rushConfig?.rushDays && rushConfig.rushAmount
      ? { days: rushConfig.rushDays, amount: rushConfig.rushAmount }
      : null;
  const privateFee = layout.gallery?.config.privateFee || null;
  const pricing = {
    types: catalog.types,
    currency: catalog.currency,
    needsType,
    // The whole step waits only on first load; a new type's questions load
    // in place under the type choice.
    isLoading: catalog.isLoading || (!needsType && schema.isLoading),
    isFormLoading: schema.isLoading,
    isError: schema.isError,
    retry: schema.refetch,
    rush,
    isRush: Boolean(
      rush && state.deadline && daysUntil(state.deadline) < rush.days,
    ),
    allowGalleryPost: catalog.allowGalleryPost,
    privateFee,
    isPrivateFee: !catalog.allowGalleryPost && privateFee !== null,
    estimate: estimate.low,
    estimateHigh: estimate.high,
    estimateMode: estimate.mode,
    isEstimating: estimate.isUpdating,
  };

  const limitInfo = limitQuery.data?.data;
  const waiting =
    refusedAt ??
    (limitInfo && limitInfo.count >= limitInfo.limit ? limitInfo.count : null);
  const more = {
    atLimit: waiting !== null,
    waiting: waiting ?? 0,
    sent: moreSent || Boolean(limitInfo?.moreRequested),
    headingRef: moreHeadingRef,
    send: async (message: string) => {
      await requestMore.mutateAsync({
        data: {
          artistId,
          message: message || undefined,
          ...(user
            ? {}
            : {
                clientEmail: state.matchedIdentity?.hasEmail
                  ? undefined
                  : state.clientEmail.trim() || undefined,
                matchedProfileId: state.matchedIdentity?.profileId,
              }),
        },
      });
      setMoreSent(true);
    },
  };
  const showMoreNote = () =>
    requestAnimationFrame(() => {
      const heading = moreHeadingRef.current;
      heading?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      heading?.focus({ preventScroll: true });
    });

  const isIdeaEmpty = isTiptapDocEmpty(state.idea);
  const contactHandle = contactHandleOf(state);
  const needsIdentity = !isAuthLoading && !user;

  const suggestedIdentity = useIdentityMatch({
    name: state.clientName,
    handle: contactHandle,
    email: state.clientEmail,
    enabled: needsIdentity && !state.matchedIdentity,
    declinedProfileIds: state.declinedProfileIds,
  });

  // Once the client edits, the kept draft is just their form.
  const update = <K extends keyof CommissionFormState>(
    key: K,
    value: CommissionFormState[K],
  ) => {
    setIsDraftRestored(false);
    setState((prev) => ({ ...prev, [key]: value }));
  };

  const setAnswer = (fieldId: string, answer: FormAnswer) => {
    setIsDraftRestored(false);
    setState((prev) => ({
      ...prev,
      answers: { ...prev.answers, [fieldId]: answer },
    }));
  };

  const submit = async () => {
    if (isIdeaEmpty) return;
    if (more.atLimit) {
      showMoreNote();
      return;
    }
    if (!layout.form) {
      setHasSubmitError(true);
      schema.refetch();
      return;
    }
    setHasSubmitError(false);

    try {
      setSubmittedOrder(await submitWithUploads(layout.form.id));
    } catch (error) {
      if (error instanceof ApiError && error.code === UNCONFIRMED_LIMIT_CODE) {
        const limit = error.body?.limit;
        setRefusedAt(typeof limit === 'number' ? limit : 0);
        showMoreNote();
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        // The artist published new terms; the client reads and ticks again.
        setTermsChanged(true);
        void termsQuery.refetch();
        return;
      }
      setHasSubmitError(true);
      schema.refetch();
      return;
    }

    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    setIsSubmitted(true);
  };

  const submitWithUploads = async (formId: string) => {
    const uploaderName = state.clientName.trim() || user?.name || undefined;
    const uploaded = await Promise.all(
      files.map((file) => uploadImage(file, uploaderName)),
    );

    const response = await submitCommission.mutateAsync({
      data: {
        artistId,
        idea: state.idea,
        deadline: state.deadline || undefined,
        commissionTypeId: state.commissionTypeId || undefined,
        formId,
        answers,
        ...(user
          ? {}
          : {
              clientName: state.clientName,
              clientEmail: state.matchedIdentity?.hasEmail
                ? undefined
                : state.clientEmail.trim() || undefined,
              clientHandle: contactHandle || undefined,
              matchedProfileId: state.matchedIdentity?.profileId,
            }),
        contactPlatform: state.contactPlatform,
        contactValue:
          state.contactPlatform === EMAIL_CONTACT_PLATFORM
            ? undefined
            : state.contactValue,
        referenceAssets: uploaded.map((asset) => asset.key),
        referenceUrls: state.referenceLinks,
        isPublic: state.isPublic,
        allowGalleryPost: catalog.allowGalleryPost,
        termsVersionId: state.acceptedTermsVersionId ?? undefined,
      },
    });
    return {
      accessCode: response.data.accessCode,
      publicCode: response.data.publicCode,
    };
  };

  const confirmIdentity = (identity: CommissionIdentityDto) =>
    setState((prev) => ({
      ...prev,
      matchedIdentity: identity,
      clientName: identity.displayName,
    }));

  const declineIdentity = (identity: CommissionIdentityDto) =>
    setState((prev) => ({
      ...prev,
      declinedProfileIds: [...prev.declinedProfileIds, identity.profileId],
    }));

  const clearIdentity = () =>
    setState((prev) => ({
      ...prev,
      matchedIdentity: null,
      declinedProfileIds: prev.matchedIdentity
        ? [...prev.declinedProfileIds, prev.matchedIdentity.profileId]
        : prev.declinedProfileIds,
      contactPlatform: EMAIL_CONTACT_PLATFORM,
      contactValue: '',
      isNewContact: false,
    }));

  const reset = () => {
    setState(INITIAL_STATE);
    setFiles([]);
    setIsDraftRestored(false);
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  };

  return {
    state,
    update,
    setAnswer,
    layout,
    answers,
    catalog,
    files,
    setFiles: (next: File[]) => {
      setIsDraftRestored(false);
      setFiles(next);
    },
    terms,
    more,
    submit,
    reset,
    isSubmitting: submitCommission.isPending || isUploading,
    isSubmitted,
    orderAccessCode: submittedOrder?.accessCode ?? null,
    orderPublicCode: submittedOrder?.publicCode ?? null,
    signedInIdentity: user
      ? {
          displayName: myIdentity?.displayName ?? user.name,
          handle: myIdentity?.handle ?? null,
          avatarUrl: myIdentity?.avatarUrl ?? user.avatarUrl,
        }
      : null,
    isSignedIn: Boolean(user),
    needsIdentity,
    suggestedIdentity,
    confirmIdentity,
    declineIdentity,
    clearIdentity,
    hasSubmitError,
    isDraftRestored,
    dismissDraftNotice: () => setIsDraftRestored(false),
    isIdeaEmpty,
    pricing,
    earliestDeadline: earliestDeadline(),
  };
}
