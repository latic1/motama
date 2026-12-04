import type { CurrencyCode, CurrencySetting, Order } from "./types";

// Fixed locale and time zone, so the server and the browser print the same thing.
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export const cedis = (amount: number) => `GH₵ ${number.format(amount)}`;

export const SYMBOL: Record<CurrencyCode, string> = { GHS: "GH₵ ", USD: "$", GBP: "£", EUR: "€" };
export const CURRENCY_NAME: Record<CurrencyCode, string> = {
  GHS: "Ghana cedi",
  USD: "US dollar",
  GBP: "British pound",
  EUR: "Euro",
};

/** A cedi price as the shopper sees it abroad: rate, plus buffer, rounded up. */
export function convert(cedisAmount: number, c: CurrencySetting, bufferPercent: number) {
  const rate = c.override ?? c.rate;
  const raw = (cedisAmount / rate) * (1 + bufferPercent / 100);
  return Math.ceil(raw / c.roundTo) * c.roundTo;
}

export const money = (amount: number, code: CurrencyCode) =>
  code === "GHS" ? cedis(amount) : `${SYMBOL[code]}${number.format(amount)}`;

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Accra" });
const dateYearFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Accra" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });

export const shortDate = (iso: string) => dateFmt.format(new Date(iso));
export const longDate = (iso: string) => dateYearFmt.format(new Date(iso));
export const dateTime = (iso: string) => `${dateFmt.format(new Date(iso))}, ${timeFmt.format(new Date(iso))}`;

export const orderSubtotal = (o: Order) => o.items.reduce((n, it) => n + it.price * it.qty, 0);
export const orderTotal = (o: Order) => orderSubtotal(o) - o.discount + o.delivery + o.duties;

/** Digits only, for wa.me and tel: links. */
export const phoneDigits = (phone: string) => phone.replace(/[^\d]/g, "");
