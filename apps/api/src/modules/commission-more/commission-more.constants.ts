import { CommissionStatus } from '@prisma/client';

/// SystemParameters key: how many requests a client may have waiting on the artist
export const MAX_UNCONFIRMED_CONFIG_TYPE = 'art.commission.maxunconfirmed';
export const DEFAULT_MAX_UNCONFIRMED = 3;

/// Requests the artist hasn't confirmed yet
export const UNCONFIRMED_STATUSES: CommissionStatus[] = [
  CommissionStatus.PENDING,
];

/// SystemParameters key holding the email template sent to the artist
export const MORE_REQUEST_EMAIL_TEMPLATE_CONFIG_TYPE =
  'art.commissionmore.templateid';

export const MORE_REQUEST_MESSAGE_MAX = 500;

/// Error code clients read to show the "request more" note
export const UNCONFIRMED_LIMIT_CODE = 'UNCONFIRMED_LIMIT';

export const MORE_REQUEST_RATE_LIMIT_KEY_PREFIX =
  'rate-limit:art:more-requests';
export const MORE_REQUEST_RATE_LIMIT_WINDOW_SECONDS = 60 * 60;
export const MORE_REQUEST_RATE_LIMIT = 10;
