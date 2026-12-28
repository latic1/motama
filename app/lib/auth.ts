import "server-only";

import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { after } from "next/server";
import { getDb } from "../db";
import * as schema from "../db/schema";
import { AUTH_PASSWORD_MAX_LENGTH } from "./password-limits";
import { sendConfirmAddressEmail, sendPasswordChangedEmail, sendPasswordResetEmail } from "./auth-emails";
import { NAME_ERROR, readName } from "./safe-text";

// Sign-in with Better Auth, running in this app and storing its data in Neon.
//
// Needs two settings (in .env.local locally, and in Vercel's environment
// variables for the live site):
//   BETTER_AUTH_SECRET  a long random value that signs the sign-in cookies
//   BETTER_AUTH_URL     the site's address, e.g. http://localhost:3000
//
// Shoppers sign up and sign in on the shop's account pages; checkout needs an
// account. Everyone who signs up is a customer: the "owner" role (the only one
// allowed into the admin) is never set from a form, only by
// `npm run admin:create-owner`.

/** Better Auth accepts any text as a name, and names are used in emails. */
function cleanName(value: string) {
  const name = readName(value);
  if (!name) throw new APIError("BAD_REQUEST", { code: "INVALID_NAME", message: NAME_ERROR });
  return { data: { name } };
}

function createAuth() {
  return betterAuth({
    appName: "Mottama",
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
        rateLimit: schema.rateLimit,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: AUTH_PASSWORD_MAX_LENGTH,
      resetPasswordTokenExpiresIn: 60 * 60, // an hour, as the email says
      // Whoever knew the old password is signed out too.
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => { await sendPasswordResetEmail(user, token); },
      onPasswordReset: async ({ user }) => {
        after(() => sendPasswordChangedEmail(user));
      },
    },
    // Asked for, but not needed to sign in or check out.
    emailVerification: {
      sendOnSignUp: true,
      expiresIn: 60 * 60 * 24, // a day, as the email says
      sendVerificationEmail: async ({ user, url }) => { await sendConfirmAddressEmail(user, url); },
    },
    advanced: {
      // Emails go out after the answer is sent, so how long it takes doesn't
      // give away whether an address has an account.
      backgroundTasks: { handler: (task) => after(() => task) },
    },
    user: {
      additionalFields: {
        // Never set from a sign-up form: only the owner script changes it.
        role: { type: "string", required: false, defaultValue: "customer", input: false },
      },
    },
    databaseHooks: {
      user: {
        create: { before: async (user) => cleanName(user.name) },
        update: { before: async (user) => (user.name === undefined ? undefined : cleanName(user.name)) },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // a week
      updateAge: 60 * 60 * 24, // extended at most once a day while in use
    },
    // Slows down password guessing. Kept in the database so the limit holds
    // across every server instance, not just one.
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60 * 10, max: 5 },
        "/request-password-reset": { window: 60 * 10, max: 5 },
        "/reset-password": { window: 60 * 10, max: 10 },
        "/send-verification-email": { window: 60 * 10, max: 3 },
      },
    },
    // Lets server actions set the sign-in cookie. Must be the last plugin.
    plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;

// Created on first use, like the database, so `next build` needs no settings.
const globalForAuth = globalThis as unknown as { auth?: Auth };

export function getAuth(): Auth {
  if (!globalForAuth.auth) {
    if (!process.env.BETTER_AUTH_SECRET) {
      throw new Error("BETTER_AUTH_SECRET is not set. Add it to .env.local, and to Vercel's environment variables.");
    }
    globalForAuth.auth = createAuth();
  }
  return globalForAuth.auth;
}
