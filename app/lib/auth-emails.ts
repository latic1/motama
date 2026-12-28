import "server-only";

import { sendEmail } from "./email";
import { buildEmail, siteUrl } from "./email-layout";
import { withinHourlyLimit } from "./limits";
import { greeting } from "./safe-text";

// Emails about someone's account. They're always sent: people can't get back
// into their account without them, so there's no switch in the admin.

type Person = { id: string; name: string; email: string };

// Links can be asked for by anyone who knows an address, so each account gets
// a few an hour however many computers ask.
const PER_HOUR = 5;
export type DeliveryResult = { ok: true } | { ok: false };

/** Runs in the background, so a problem is logged rather than thrown. */
async function send(what: string, user: Person, build: () => ReturnType<typeof buildEmail>, limited = true) {
  try {
    if (limited && !(await withinHourlyLimit(`email:${what}:${user.id}`, PER_HOUR))) return { ok: false } as DeliveryResult;
    return { ok: await sendEmail({ to: user.email, ...build() }) } as DeliveryResult;
  } catch (e) {
    console.error(`The ${what} email failed`, e);
    return { ok: false } as DeliveryResult;
  }
}

export const sendPasswordResetEmail = (user: Person, token: string) =>
  send("password-reset", user, () =>
    buildEmail({
      subject: "Reset your Mottama password",
      heading: "Reset your password",
      paragraphs: [greeting(user.name), "Use the button below to choose a new password. The link works once, for one hour."],
      button: { label: "Choose a new password", href: siteUrl(`/account/reset-password?token=${encodeURIComponent(token)}`) },
      note: "If you didn't ask for this, you can ignore this email. Your password stays the same.",
    }),
  );

export const sendPasswordChangedEmail = (user: Person) =>
  send(
    "password-changed",
    user,
    () =>
      buildEmail({
        subject: "Your Mottama password was changed",
        heading: "Your password was changed",
        paragraphs: [
          greeting(user.name),
          "The password for your Mottama account was just changed, and every device was signed out. Sign in again with your new password.",
        ],
        button: { label: "Sign in", href: siteUrl("/account/sign-in") },
        note: "If this wasn't you, reset your password straight away and contact us.",
      }),
    false,
  );

export const sendConfirmAddressEmail = (user: Person, url: string) =>
  send("confirm-address", user, () =>
    buildEmail({
      subject: "Confirm your email for Mottama",
      heading: "Welcome to Mottama",
      paragraphs: [
        // No name: whoever signed up may not own this address.
        "Hello,",
        "Thank you for creating an account. Please confirm this is your email address, so we know your order updates reach you. The link works for 24 hours.",
      ],
      button: { label: "Confirm my email", href: url },
      note: "If you didn't create this account, you can ignore this email.",
    }),
  );

export const sendAdminInviteEmail = (invitation: { name: string; email: string }, token: string, role: "owner" | "staff") =>
  send(
    "admin-invite",
    { id: invitation.email, ...invitation },
    () =>
      buildEmail({
        subject: "You're invited to the Mottama admin",
        heading: "You're invited",
        paragraphs: [
          `Hello ${invitation.name},`,
          `You have been invited to use the Mottama admin as ${role === "owner" ? "an owner" : "a staff member"}. The invitation works once and expires in seven days.`,
        ],
        button: { label: "Create your admin account", href: siteUrl(`/admin/accept-invite?token=${encodeURIComponent(token)}`) },
        note: "If you weren't expecting this invitation, you can ignore this email.",
      }),
    false,
  );
