import "server-only";

import { escapeHtml, type Email } from "./email";

// The look shared by every email to customers, with a plain-text copy for mail
// apps that don't show HTML. Styles are inline and the layout is a table
// because that's all many mail apps understand.

export type EmailRow = { label: string; value: string; strong?: boolean };

export type EmailContent = {
  subject: string;
  heading: string;
  /** Plain text; made safe here. */
  paragraphs: string[];
  /** Lines with an amount on the right, such as an order's items and total. */
  rows?: EmailRow[];
  button?: { label: string; href: string };
  /** Small print under the button. */
  note?: string;
};

/** The site's address, for links in emails. */
export const siteUrl = (path: string) => new URL(path, process.env.BETTER_AUTH_URL || "http://localhost:3000").href;

export function buildEmail(c: EmailContent): Omit<Email, "to"> {
  const p = (t: string, style = "") =>
    `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;${style}">${escapeHtml(t).replace(/\n/g, "<br>")}</p>`;
  const rows = c.rows?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;border-top:1px solid #e5e5e5">${c.rows
        .map((r) => {
          const cell = `padding:10px 0;border-bottom:1px solid #e5e5e5;font-size:15px;line-height:1.5;vertical-align:top;${r.strong ? "font-weight:bold;" : ""}`;
          return `<tr><td style="${cell}">${escapeHtml(r.label)}</td><td align="right" style="${cell}padding-left:16px;white-space:nowrap">${escapeHtml(r.value)}</td></tr>`;
        })
        .join("")}</table>`
    : "";
  const button = c.button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(c.button.href)}" style="display:inline-block;background:#000000;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;padding:14px 28px;border-radius:2px">${escapeHtml(c.button.label)}</a></p>`
    : "";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(c.subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f4;color:#000000;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">
<tr><td style="padding:28px 24px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;letter-spacing:2px">MOTTAMA</td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;font-weight:bold">${escapeHtml(c.heading)}</h1>
${c.paragraphs.map((t) => p(t)).join("\n")}
${rows}${button}${c.note ? p(c.note, "font-size:13px;color:#696969;margin-bottom:0;") : ""}
</td></tr></table>
</td></tr></table>
</body></html>`;
  const text = [
    c.heading,
    ...c.paragraphs,
    ...(c.rows?.length ? [c.rows.map((r) => `${r.label}: ${r.value}`).join("\n")] : []),
    ...(c.button ? [`${c.button.label}: ${c.button.href}`] : []),
    ...(c.note ? [c.note] : []),
    "Mottama",
  ].join("\n\n");
  return { subject: c.subject, text, html };
}
