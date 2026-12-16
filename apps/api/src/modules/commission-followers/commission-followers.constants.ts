export const FOLLOWERS_TEMPLATE_CONFIG_TYPE = 'art.commissionopen.templateid';
export const FOLLOWERS_BATCH_SIZE_TYPE = 'art.followers.batchsize';
export const FOLLOWERS_SITE_URL_TYPE = 'art.siteurl';

export const DEFAULT_FOLLOWERS_BATCH_SIZE = 50;
export const DEFAULT_SITE_URL = 'https://art.hatohui.com';
/** The next batch goes out on the next queue run. */
export const NEXT_BATCH_DELAY_MS = 60_000;

export const FOLLOW_STATUSES = ['ADDED', 'ALREADY_FOLLOWING'] as const;
export type FollowStatus = (typeof FOLLOW_STATUSES)[number];
