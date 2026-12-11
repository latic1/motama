"use client";

import { useState, type FormEvent } from "react";
import { CONTACT_EMAIL } from "../data/contact";
import { Field, PrimaryButton, textareaClass } from "./account/fields";

// There is no mail server yet, so the form opens the visitor's own email app
// with the message filled in, addressed to CONTACT_EMAIL.
export function ContactForm() {
  const [opened, setOpened] = useState(false);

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
  );
}
