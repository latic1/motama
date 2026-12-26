"use client";

import { useState, useTransition, type FormEvent } from "react";
import { sendContactMessage } from "../lib/contact-actions";
import { Field, PrimaryButton, textareaClass } from "./account/fields";
import { useSiteInfo } from "./ShopContent";

// Sends the message to the shop's email (Admin → Content → Contact and
// social). WhatsApp and phone are offered too when they're set.
export function ContactForm() {
  const [result, setResult] = useState<"sent" | { error: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const { email: CONTACT_EMAIL, whatsapp, phone } = useSiteInfo();
  const digits = (n: string) => n.replace(/[^\d]/g, "");
  // wa.me needs the country code: a local Ghana number (024…) becomes 23324….
  const waNumber = digits(whatsapp).replace(/^0/, "233");

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const s = (k: string) => String(d.get(k) ?? "");
    setResult(null);
    startTransition(async () => {
      try {
        const r = await sendContactMessage({
          name: s("name"),
          email: s("email"),
          order: s("order"),
          message: s("message"),
          website: s("website"),
        });
        if (r.ok) form.reset();
        setResult(r.ok ? "sent" : { error: r.error });
      } catch {
        setResult({ error: "Your message couldn't be sent. Check your connection and try again." });
      }
    });
  };

  return (
    <>
      {(waNumber || digits(phone)) && (
        <div className="flex flex-wrap gap-3">
          {waNumber && (
            <a
              href={`https://wa.me/${waNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[2px] bg-black px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-85"
            >
              Chat on WhatsApp ↗
            </a>
          )}
          {digits(phone) && (
            <a
              href={`tel:${phone.replace(/[^\d+]/g, "")}`}
              className="rounded-[2px] px-6 py-3 text-sm font-medium ring-1 ring-black ring-inset transition-colors hover:bg-black hover:text-white"
            >
              Call {phone}
            </a>
          )}
        </div>
      )}
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-5 rounded-[10px] bg-surface p-6 md:p-8"
    >
      <h2 className="text-xl leading-[1.4] font-medium">Send us a message</h2>
      {/* Locked while sending, so nothing typed meanwhile is lost when the form clears. */}
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-5 disabled:opacity-60">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Name" name="name" autoComplete="name" required />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
      </div>
      <Field label="Order number" name="order" />
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Message</span>
        <textarea name="message" required rows={5} className={textareaClass} />
      </label>
      </fieldset>
      {/* Hidden from people; bots that fill in everything give themselves away. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <PrimaryButton type="submit" className="self-start" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </PrimaryButton>
      {result === "sent" && (
        <p role="status" className="text-sm text-black/70">
          Thank you, your message has been sent. We&apos;ll reply by email.
        </p>
      )}
      {result && result !== "sent" && (
        <p role="alert" className="text-sm text-sale">
          {result.error} You can also email us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      )}
    </form>
    </>
  );
}
