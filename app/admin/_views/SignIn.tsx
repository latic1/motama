"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { btn, TextField } from "../_components/ui";

// PREVIEW: no code is sent and any 6 digits work. Better Auth replaces this,
// sending the code on WhatsApp (to a phone number) or by email.
export function SignIn() {
  const router = useRouter();
  const [who, setWho] = useState("");
  const [step, setStep] = useState<"who" | "code">("who");
  const [code, setCode] = useState("");
  const isPhone = /^[+\d][\d\s-]{6,}$/.test(who.trim());

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (who.trim()) setStep("code");
  };
  const check = (e: FormEvent) => {
    e.preventDefault();
    if (code.length === 6) router.push("/admin");
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-8 rounded-[2px] border border-black/10 bg-white p-6 md:p-8">
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="font-logo text-[30px] leading-none font-medium tracking-[0.06em]">MOTAMA</span>
          <span className="text-[12px] font-medium tracking-[0.08em] text-muted uppercase">Admin</span>
        </div>
        {step === "who" ? (
          <form onSubmit={send} className="flex flex-col gap-4">
            <h1 className="text-[22px] font-semibold">Sign in</h1>
            <TextField
              label="Email or WhatsApp number"
              autoComplete="username"
              value={who}
              onChange={(e) => setWho(e.target.value)}
              placeholder="you@example.com or +233 …"
              autoFocus
            />
            <button type="submit" className={btn.primary} disabled={!who.trim()}>
              Send me a code
            </button>
          </form>
        ) : (
          <form onSubmit={check} className="flex flex-col gap-4">
            <h1 className="text-[22px] font-semibold">Enter your code</h1>
            <p className="-mt-2 text-[15px] text-muted">
              We sent a 6-digit code {isPhone ? "on WhatsApp to" : "to"} <strong className="font-medium text-black">{who.trim()}</strong>.
            </p>
            <TextField
              label="Code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="[&_input]:text-center [&_input]:text-[22px] [&_input]:tracking-[0.4em]"
              autoFocus
            />
            <button type="submit" className={btn.primary} disabled={code.length !== 6}>
              Sign in
            </button>
            <div className="flex flex-col items-center gap-1 text-[14px]">
              {isPhone && (
                <button type="button" className="h-11 cursor-pointer underline underline-offset-4">
                  Send it by SMS instead
                </button>
              )}
              <button type="button" className="h-11 cursor-pointer text-muted underline underline-offset-4" onClick={() => setStep("who")}>
                Use a different email or number
              </button>
            </div>
          </form>
        )}
        <p className="rounded-[2px] bg-ribbon px-3 py-2 text-[13px] leading-snug">
          <strong className="font-semibold">Preview.</strong> No code is sent; any 6 digits sign you in.
        </p>
      </div>
    </main>
  );
}
