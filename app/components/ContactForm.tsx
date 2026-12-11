"use client";

import { useState, type FormEvent } from "react";
import { Field, PrimaryButton, textareaClass } from "./account/fields";
import { useSiteInfo } from "./ShopContent";

// There is no mail server yet, so the form opens the visitor's own email app
// with the message filled in, addressed to the shop's email (Admin → Content →
// Contact and social). WhatsApp and phone are offered too when they're set.
export function ContactForm() {
  const [opened, setOpened] = useState(false);
  const { email: CONTACT_EMAIL, whatsapp, phone } = useSiteInfo();
  const digits = (n: string) => n.replace(/[^\d]/g, "");
  // wa.me needs the country code: a local Ghana number (024…) becomes 23324….
  const waNumber = digits(whatsapp).replace(/^0/, "233");

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const s = (k: string) => String(d.get(k) ?? "").trim();
    const order = s("order");
    const subject = order ? `Question about order ${order}` : "Question for Mottama";
    const body = [
      s("message"),
      "",
      `${s("name")} (${s("email")})`,
      ...(order ? [`Order number: ${order}`] : []),
    ].join("\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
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
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Name" name="name" autoComplete="name" required />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
      </div>
      <Field label="Order number" name="order" />
      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">Message</span>
        <textarea name="message" required rows={5} className={textareaClass} />
      </label>
      <PrimaryButton type="submit" className="self-start">
        Send message
      </PrimaryButton>
      {opened && (
        <p role="status" className="text-sm text-black/70">
          Your email app should now open with your message ready to send. If it
          didn&apos;t, email us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-black underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      )}
    </form>
    </>
  );
}
