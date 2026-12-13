/// SystemParameters key holding the email template for a declined request
export const DECLINE_EMAIL_TEMPLATE_CONFIG_TYPE =
  'art.commissiondeclined.templateid';

/// The artist can undo a decline for 10 seconds; the email waits longer
export const DECLINE_EMAIL_DELAY_MS = 60_000;
