import "server-only";

import { Configuration, SendApi, type V1SendRequest } from "hostinger-mail-api-sdk";

// Sends email from Mottama's own mailbox, through Hostinger's Mail API.
//
// Needs two settings (in .env.local locally, and in Vercel's environment
// variables for the live site):
//   HOSTINGER_MAIL_TOKEN       a Mail API access token
//   HOSTINGER_MAIL_MAILBOX_ID  the resource ID of the mailbox to send from
//
// Call this from server code that decides who the email goes to. Don't expose
// it as a route that takes any recipient: that would let anyone send spam as
// Mottama.

export type Email = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export const emailReady = () => !!(process.env.HOSTINGER_MAIL_TOKEN && process.env.HOSTINGER_MAIL_MAILBOX_ID);

/** Text from a visitor, made safe to place inside an email's HTML. */
export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/**
 * True once Hostinger has accepted the email. It's delivered a few seconds
 * later, and a failure after that isn't reported here.
 */
export async function sendEmail({ to, subject, text, html }: Email): Promise<boolean> {
  const accessToken = process.env.HOSTINGER_MAIL_TOKEN;
  const mailbox = process.env.HOSTINGER_MAIL_MAILBOX_ID;
  if (!accessToken || !mailbox) {
    console.error("Email not sent: HOSTINGER_MAIL_TOKEN or HOSTINGER_MAIL_MAILBOX_ID is not set.");
    return false;
  }
  const message = {
    to: [to],
    displayName: "Mottama",
    // One line: a line break has no place in a subject.
    subject: subject.replace(/\s+/g, " ").trim(),
    text,
    ...(html ? { html } : {}),
  };
  try {
    // The SDK's types mark every field as required; the API only needs these.
    await new SendApi(new Configuration({ accessToken })).sendEmail(mailbox, message as V1SendRequest, { timeout: 10000 });
    return true;
  } catch (e) {
    // Only the status: the full error holds the access token and the message.
    const status = (e as { response?: { status?: number } }).response?.status;
    console.error(`Email not sent: Hostinger answered ${status ?? "nothing"}.`);
    return false;
  }
}
