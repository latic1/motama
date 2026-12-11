"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { authClient } from "../../lib/auth-client";
import { PageBanner } from "../sections";
import { Field, PrimaryButton } from "./fields";

const MIN_PASSWORD = 12;

/** Where to go after signing in: the page that sent us here, or the account overview. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

const noSubscribe = () => () => {};

/**
 * Keeps the "come back to" page when moving between sign-in and register. The
 * server render has no address bar, so the plain link is used until hydration.
 */
function useWithNext(href: string) {
  return useSyncExternalStore(
    noSubscribe,
    () => {
      const next = new URLSearchParams(window.location.search).get("next");
      return next ? `${href}?next=${encodeURIComponent(next)}` : href;
    },
    () => href,
  );
}

function AuthLayout({
  title,
  intro,
  children,
  footer,
}: {
  title: string;
  intro: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <>
      <PageBanner title={title} />
      <section className="gutter w-full pt-12 pb-20">
        <div className="mx-auto flex w-full max-w-[440px] flex-col gap-6">
          <p className="text-base leading-[1.6] text-black/75">{intro}</p>
          {children}
          <div className="border-t border-surface pt-5 text-sm text-black/75">{footer}</div>
        </div>
      </section>
    </>
  );
}

function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm text-sale">
      {children}
    </p>
  );
}

export function SignInForm() {
  const router = useRouter();
  const registerHref = useWithNext("/account/register");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.email({
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
    });
    if (error) {
      setBusy(false);
      setError(
        error.status === 429
          ? "Too many tries. Please wait a minute, then try again."
          : "That email and password don't match. Check them and try again.",
      );
      return;
    }
    router.replace(nextPath());
    router.refresh();
  };

  return (
    <AuthLayout
      title="Sign in"
      intro="Welcome back. Sign in to check out, and to see your orders, addresses and details."
      footer={
        <>
          New to Mottama?{" "}
          <Link href={registerHref} className="font-medium text-black underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Link href="/account/forgot-password" className="-mt-2 self-end text-sm underline underline-offset-4">
          Forgot your password?
        </Link>
        {error && <ErrorText>{error}</ErrorText>}
        <PrimaryButton type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </PrimaryButton>
      </form>
    </AuthLayout>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const signInHref = useWithNext("/account/sign-in");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = `${String(data.get("firstName")).trim()} ${String(data.get("lastName")).trim()}`.trim();
    setBusy(true);
    setError(null);
    const { error } = await authClient.signUp.email({
      name,
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
    });
    if (error) {
      setBusy(false);
      setError(
        error.status === 429
          ? "Too many tries. Please wait a few minutes, then try again."
          : error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
            ? "An account with this email already exists. Sign in instead."
            : error.code === "PASSWORD_TOO_SHORT"
              ? `Please choose a password of at least ${MIN_PASSWORD} characters.`
              : (error.message ?? "Your account couldn't be created. Please try again."),
      );
      return;
    }
    router.replace(nextPath());
    router.refresh();
  };

  return (
    <AuthLayout
      title="Create account"
      intro="Create an account to check out, follow your orders and save your addresses."
      footer={
        <>
          Already have an account?{" "}
          <Link href={signInHref} className="font-medium text-black underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name" name="firstName" autoComplete="given-name" required maxLength={60} />
          <Field label="Last name" name="lastName" autoComplete="family-name" required maxLength={60} />
        </div>
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          maxLength={128}
          required
          hint={`At least ${MIN_PASSWORD} characters.`}
        />
        {error && <ErrorText>{error}</ErrorText>}
        <PrimaryButton type="submit" disabled={busy}>
          {busy ? "Creating your account…" : "Create account"}
        </PrimaryButton>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordForm() {
  return (
    <AuthLayout
      title="Reset password"
      intro="Resetting your password by email isn't available yet."
      footer={
        <Link href="/account/sign-in" className="font-medium text-black underline underline-offset-4">
          Back to sign in
        </Link>
      }
    >
      <p className="rounded-[10px] bg-surface p-5 text-base leading-[1.6]">
        If you can&apos;t sign in, please{" "}
        <Link href="/contact" className="underline underline-offset-4">
          contact us
        </Link>{" "}
        from the email address on your account, and we&apos;ll help you get back in.
      </p>
    </AuthLayout>
  );
}
