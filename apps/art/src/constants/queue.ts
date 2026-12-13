import { QueueStage } from '@hatohui/models';

export const QUEUE_STAGE_ORDER: QueueStage[] = [
  QueueStage.WAITING,
  QueueStage.SKETCHING,
  QueueStage.IN_PROGRESS,
];

/** Board columns, left to right (top to bottom on phone), in the order a piece moves */
export const QUEUE_COLUMN_ORDER: QueueStage[] = QUEUE_STAGE_ORDER;

/** i18n keys under queue.progress, in the order a piece moves through them */
export const ORDER_PROGRESS_STEPS = [
  'queued',
  'sketch',
  'lineArt',
  'colour',
  'delivered',
] as const;

export const FIND_MY_ORDER_EMAIL_ID = 'find-my-order-email';

export const PASSCODE_MIN_LENGTH = 4;
export const PASSCODE_MAX_LENGTH = 64;

export const HTTP_FORBIDDEN = 403;
export const HTTP_NOT_FOUND = 404;
export const HTTP_TOO_MANY_REQUESTS = 429;

export const PASSCODE_COPIED_FLASH_MS = 2000;

export const QUEUE_ROUTE = '/queue';
export const queueOrderPath = (accessCode: string) =>
  `${QUEUE_ROUTE}/${accessCode}`;

export const QUEUE_PASSCODE_INPUT_ID = 'queue-passcode';
export const QUEUE_UNLOCK_SHEET_CLASS =
  'sm:max-w-md max-sm:top-auto max-sm:bottom-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))] max-sm:data-[state=open]:zoom-in-100 max-sm:data-[state=open]:slide-in-from-bottom max-sm:data-[state=closed]:zoom-out-100 max-sm:data-[state=closed]:slide-out-to-bottom';

/** The client's order page: one wide column with a side column on desktop. */
export const ORDER_PAGE_MAIN_CLASS =
  'mx-auto max-w-[1240px] px-4 pt-5 pb-12 sm:px-6 lg:px-10 lg:pt-10';
