"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextField } from "../_components/ui";
import { authClient } from "../../lib/auth-client";

// Owner sign-in with email and password (Better Auth). Accounts are made with
// `npm run admin:create-owner`; there is no sign-up here.
export function SignIn() {
  const router = useRouter();
  const denied = useSearchParams().has("denied");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(denied ? "That account can't use the admin." : "");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await authClient.signIn.email({ email: email.trim(), password });
    if (error) {
      setBusy(false);
      setError(
        error.status === 429
          ? "Too many tries. Wait a minute, then try again."
          : error.status === 401 || error.status === 400
            ? "That email and password don't match."
            : "Couldn't sign in just now. Try again in a moment.",
      );
      return;
    }
    router.replace("/admin");
    router.refresh();
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-8 rounded-xl border bg-card shadow-sm p-6 md:p-8">
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="font-logo text-[30px] leading-none font-medium tracking-[0.06em]">MOTTAMA</span>
          <span className="text-[12px] font-medium tracking-[0.08em] text-muted-foreground uppercase">Admin</span>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <h1 className="text-[22px] font-semibold">Sign in</h1>
          <TextField
            label="Email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoFocus
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Button type="submit" disabled={busy || !email.trim() || !password}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
          <Link href="/account/forgot-password" className="self-center py-2 text-sm underline underline-offset-4">
            Forgot your password?
          </Link>
        </form>
      </div>
    </main>
  );
}
