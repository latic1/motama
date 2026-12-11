"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { PageBanner } from "../sections";
import { accounts } from "./account-store";
import { DemoNotice, Field, PrimaryButton } from "./fields";

/** Where to go after signing in: the page that sent us here, or the account overview. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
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
          <DemoNotice>
            accounts are saved only in this browser, and any password works. Nothing is sent
            anywhere.
          </DemoNotice>
        </div>
      </section>
    </>
  );
}

export function SignInForm() {
  const router = useRouter();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    accounts.signIn(email);
    router.push(nextPath());
  };

  return (
    <AuthLayout
      title="Sign in"
      intro="Welcome back. Sign in to see your orders, addresses and details."
      footer={
        <>
          New to Mottama?{" "}
          <Link href="/account/register" className="font-medium text-black underline underline-offset-4">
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
        <PrimaryButton type="submit">Sign in</PrimaryButton>
      </form>
    </AuthLayout>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const err = accounts.register({
      firstName: String(data.get("firstName")).trim(),
      lastName: String(data.get("lastName")).trim(),
      email: String(data.get("email")),
    });
    if (err) {
      setError(err);
      return;
    }
    router.push(nextPath());
  };

  return (
    <AuthLayout
      title="Create account"
      intro="Create an account to check out faster, track your orders and save your addresses."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/account/sign-in" className="font-medium text-black underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name" name="firstName" autoComplete="given-name" required />
          <Field label="Last name" name="lastName" autoComplete="family-name" required />
        </div>
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          hint="At least 8 characters."
        />
        {error && (
          <p role="alert" className="text-sm text-sale">
            {error}
          </p>
        )}
        <PrimaryButton type="submit">Create account</PrimaryButton>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSentTo(String(new FormData(e.currentTarget).get("email")));
  };

  return (
    <AuthLayout
      title="Reset password"
      intro="Enter your email and we'll send you a link to choose a new password."
      footer={
        <Link href="/account/sign-in" className="font-medium text-black underline underline-offset-4">
          Back to sign in
        </Link>
      }
    >
      {sentTo ? (
        <p role="status" className="rounded-[10px] bg-surface p-5 text-base leading-[1.6]">
          If an account exists for <strong>{sentTo}</strong>, you&apos;ll get an email with a reset
          link shortly. (In this demo no email is sent.)
        </p>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          <PrimaryButton type="submit">Send reset link</PrimaryButton>
        </form>
      )}
    </AuthLayout>
  );
}
