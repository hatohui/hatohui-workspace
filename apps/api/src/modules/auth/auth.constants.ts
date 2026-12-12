export const SESSION_COOKIE_NAME = 'hatohui_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

export const ADMIN_EMAIL_CONFIG_TYPE = 'admin.email';
export const ROLE_CACHE_TTL_SECONDS = 300;

export const ROLE_KEYS = {
  user: 'user',
  artist: 'artist',
  admin: 'admin',
} as const;
export type RoleKey = (typeof ROLE_KEYS)[keyof typeof ROLE_KEYS];

export const EMAIL_SIGN_IN_TTL_SECONDS = 15 * 60;
export const EMAIL_SIGN_IN_TOKEN_BYTES = 32;
export const EMAIL_SIGN_IN_PATH = '/auth/email';
export const EMAIL_SIGN_IN_DEFAULT_REDIRECT = '/';
export const EMAIL_SIGN_IN_RATE_LIMIT = {
  keyPrefix: 'auth:email-link',
  windowSeconds: 15 * 60,
  perEmail: 5,
  perIp: 20,
} as const;
export const EMAIL_SIGN_IN_SENDER_CONFIG_TYPES = {
  senderEmail: 'art.signin.senderemail',
  senderName: 'art.signin.sendername',
} as const;
export const ORDER_PATH_PREFIX = '/queue/';
