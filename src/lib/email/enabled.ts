/**
 * Customer accounts (magic links), drop reminders and "notify me" alerts all
 * need real emails. In production they switch on only once Resend is set up;
 * in development emails are printed in the terminal, so everything works.
 */
export function emailEnabled(): boolean {
  if (process.env.EMAIL_PROVIDER === "resend") return Boolean(process.env.RESEND_API_KEY);
  return process.env.NODE_ENV !== "production";
}
