"use client";

import { useState, type FormEvent } from "react";

// Layout only: messages aren't sent anywhere yet.
export function ContactForm() {
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-5 rounded-[10px] bg-surface p-6 md:p-8"
    >
      <h2 className="text-xl leading-[1.4] font-medium">Send us a message</h2>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Name" name="name" autoComplete="name" />
        <Field label="Email" name="email" type="email" autoComplete="email" />
      </div>
      <Field label="Order number (optional)" name="order" required={false} />
      <label className="flex flex-col gap-2.5">
        <span className="text-base leading-[1.6] tracking-[-0.02em]">Message</span>
        <textarea
          name="message"
          required
          rows={5}
          className="w-full resize-y rounded-[2px] bg-white p-3 text-base outline-none focus-visible:ring-1 focus-visible:ring-black"
        />
      </label>
      <button
        type="submit"
        className="h-10 cursor-pointer self-start rounded-[2px] bg-black px-8 text-sm font-medium text-white transition-opacity hover:opacity-85"
      >
        Send message
      </button>
      {sent && (
        <p className="text-sm text-muted">
          Thanks! This form isn’t connected yet, so your message wasn’t sent.
        </p>
      )}
    </form>
  );
}

function Field({
  label,
  required = true,
  ...input
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-2.5">
      <span className="text-base leading-[1.6] tracking-[-0.02em]">{label}</span>
      <input
        required={required}
        {...input}
        className="h-10 w-full rounded-[2px] bg-white p-3 text-base outline-none focus-visible:ring-1 focus-visible:ring-black"
      />
    </label>
  );
}
