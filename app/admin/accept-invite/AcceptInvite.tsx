"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function AcceptInvite({ token }: { token: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/invite/accept", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, name, password }),
      });
      let data: { error?: string } = {};
      try {
        data = await response.json();
      } catch {
        throw new Error("The server returned an invalid response.");
      }
      if (!response.ok) {
        setError(data.error || "The invitation could not be accepted.");
        return;
      }
      router.replace("/admin/sign-in");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-5">
      <form onSubmit={submit} className="w-full rounded-2xl border border-border bg-surface p-6">
        <h1 className="text-2xl font-semibold">Join the Mottama admin</h1>
        <p className="mt-2 text-sm text-muted-foreground">Choose your name and a password to accept the invitation.</p>
        <label className="mt-6 block text-sm font-medium">Name<input className="mt-2 w-full rounded-xl border px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="mt-4 block text-sm font-medium">Password<input type="password" autoComplete="new-password" className="mt-2 w-full rounded-xl border px-3 py-2" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        <Button type="submit" className="mt-6 w-full" disabled={busy || !token}>{busy ? "Creating account..." : "Accept invitation"}</Button>
      </form>
    </main>
  );
}
