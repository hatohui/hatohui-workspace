export function renderSignInEmail({
  link,
  minutes,
}: {
  link: string;
  minutes: number;
}): { subject: string; html: string } {
  return {
    subject: 'Your sign-in link',
    html: `<!doctype html>
<html>
  <body style="margin:0;padding:32px 16px;background:#e8ddc9;font-family:Inter,Arial,sans-serif;color:#1f1a16;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#faf5ec;border-radius:12px;padding:32px;">
            <tr>
              <td>
                <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;">Sign in</h1>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.5;color:#4a4038;">Tap the button to sign in and keep up with your order. The link works once, for ${minutes} minutes.</p>
                <a href="${link}" style="display:inline-block;background:#b4502f;color:#faf5ec;text-decoration:none;font-size:15px;font-weight:600;padding:12px 20px;border-radius:8px;">Sign in</a>
                <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#4a4038;">If you didn't ask for this, you can ignore this email.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}
