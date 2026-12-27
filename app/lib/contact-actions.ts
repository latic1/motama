"use server";

import { headers } from "next/headers";
import { getShopContent } from "./content";
import { emailReady, escapeHtml, sendEmail } from "./email";
import { withinHourlyLimit } from "./limits";

// The contact form. Messages only ever go to the shop's own address (Admin →
// Content → Contact and social), never to one the visitor chooses.

export type ContactInput = { name: string; email: string; order: string; message: string; website: string };
export type ContactResult = { ok: true } | { ok: false; error: string };

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function sendContactMessage(input: ContactInput): Promise<ContactResult> {
  // A field people can't see: only bots fill it in. Let them think it worked.
  if (text(input?.website)) return { ok: true };

  const name = text(input?.name);
  const email = text(input?.email);
  const order = text(input?.order);
  const message = text(input?.message);
  if (!name || !message) return { ok: false, error: "Please fill in your name and message." };
  // Say so rather than quietly sending only part of what was typed.
  const tooLong = (what: string, max: number) => ({ ok: false as const, error: `Your ${what} is too long. Keep it to ${max.toLocaleString("en-US")} characters.` });
  if (name.length > 100) return tooLong("name", 100);
  if (email.length > 200) return tooLong("email address", 200);
  if (order.length > 40) return tooLong("order number", 40);
  if (message.length > 5000) return tooLong("message", 5000);
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) return { ok: false, error: "Please check your email address." };

  const failed = { ok: false as const, error: "Your message couldn't be sent just now." };
  try {
    const to = (await getShopContent()).content.site.email;
    if (!emailReady() || !to || to.endsWith(".example")) {
      console.error("Contact form: email isn't set up, or the shop's address is still the placeholder.");
      return failed;
    }
    const h = await headers();
    const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    // Per visitor first, so one person can't use up everyone's share.
    if (!(await withinHourlyLimit(`contact:${ip}`, 5)) || !(await withinHourlyLimit("contact:all", 60))) {
      return { ok: false, error: "Too many messages were sent just now. Please try again in an hour." };
    }

    const subject = order ? `Question about order ${order} from ${name}` : `Question from ${name}`;
    // Hostinger's API has no reply-to, so the message carries a reply link.
    const reply = `mailto:${encodeURIComponent(email).replace("%40", "@")}?subject=${encodeURIComponent(order ? `Your question about order ${order}` : "Your question to Mottama")}`;
    const sent = await sendEmail({
      to,
      subject,
      text: `${message}\n\nFrom: ${name}\nReply to: ${email}${order ? `\nOrder number: ${order}` : ""}\n\nSent from the contact form. Write to the address above: replying to this email doesn't reach the customer.`,
      html: `<p style="white-space:pre-wrap">${escapeHtml(message)}</p><hr><p>From: ${escapeHtml(name)}<br>Email: ${escapeHtml(email)}${order ? `<br>Order number: ${escapeHtml(order)}` : ""}</p><p><a href="${escapeHtml(reply)}">Reply to ${escapeHtml(name)}</a></p><p style="color:#696969;font-size:13px">Sent from the contact form. Use the link above: replying to this email doesn't reach the customer.</p>`,
    });
    return sent ? { ok: true } : failed;
  } catch (e) {
    console.error("Contact form failed", e);
    return failed;
  }
}
