"use client";

import { useSyncExternalStore } from "react";
import type { ShopRates } from "./content-types";

// Prices are set and stored in Ghana cedis. Shoppers abroad can see them in
// US$, £ or €, converted at the owner's rates plus a small safety margin, so a
// dip in the cedi between viewing and paying doesn't cost the shop. The rates
// come from Admin → Settings → Currencies (see useShopRates in ShopContent.tsx).

export type Currency = "GHS" | "USD" | "GBP" | "EUR";

export const currencies: { code: Currency; symbol: string; name: string }[] = [
  { code: "GHS", symbol: "GH₵", name: "Ghana cedi" },
  { code: "USD", symbol: "US$", name: "US dollar" },
  { code: "GBP", symbol: "£", name: "British pound" },
  { code: "EUR", symbol: "€", name: "Euro" },
];

/** A cedi amount in the given currency, rounded up to the owner's step (US$1, £5…). */
export function convert(cedis: number, to: Currency, rates: ShopRates) {
  if (to === "GHS") return cedis;
  const raw = (cedis / rates.cedisPer[to]) * (1 + rates.bufferPercent / 100);
  const step = rates.roundTo[to] || 1;
  // The small allowance stops 12.0000001 from rounding up to 13.
  return Math.ceil(raw / step - 1e-9) * step;
}

const formatters = new Map<string, Intl.NumberFormat>();
function formatter(code: Currency, decimals: boolean) {
  const key = code + decimals;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: code,
      // "US$" rather than "$", so nobody mistakes it for another dollar.
      currencyDisplay: code === "USD" ? "symbol" : "narrowSymbol",
      minimumFractionDigits: decimals ? 2 : 0,
      maximumFractionDigits: decimals ? 2 : 0,
    });
    formatters.set(key, f);
  }
  return f;
}

/** Shown instead of "NaN" if a price is ever missing or broken. */
const NO_PRICE = "—";

/** Formats an amount that is already in `code`: "GH₵2,220", "US$149", "£116". */
export function formatMoney(amount: number, code: Currency) {
  if (!Number.isFinite(amount)) return NO_PRICE;
  const text = formatter(code, !Number.isInteger(amount)).format(amount);
  // Intl writes cedis as "GH₵" only in some locales; make it consistent.
  return code === "GHS" ? text.replace(/^(GHS|₵)\s?/, "GH₵") : text;
}

// ---- The shopper's chosen currency ----------------------------------------

const KEY = "motama-currency";
const listeners = new Set<() => void>();
let chosen: Currency | null = null;

const isCurrency = (v: unknown): v is Currency => currencies.some((c) => c.code === v);

/** A first guess from the browser's time zone, until the shopper picks one. */
function guess(): Currency {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  // Ghana is on UTC all year, and some browsers report plain "UTC".
  if (zone === "Africa/Accra" || zone === "UTC" || zone === "Etc/UTC") return "GHS";
  if (zone === "Europe/London" || zone === "Europe/Belfast" || zone === "Europe/Guernsey" || zone === "Europe/Jersey" || zone === "Europe/Isle_of_Man") return "GBP";
  if (zone.startsWith("Europe/")) return "EUR";
  if (zone.startsWith("America/") || zone.startsWith("US/")) return "USD";
  // Elsewhere in West Africa people shop in cedis or dollars; default to cedis.
  if (zone.startsWith("Africa/")) return "GHS";
  return "USD";
}

function read(): Currency {
  if (chosen) return chosen;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {}
  chosen = isCurrency(saved) ? saved : guess();
  return chosen;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Another tab changed currency.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    chosen = null;
    onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function setCurrency(code: Currency) {
  chosen = code;
  try {
    localStorage.setItem(KEY, code);
  } catch {}
  listeners.forEach((l) => l());
}

/** The shopper's currency. The server (which can't know it) renders cedis. */
export function useCurrency(): Currency {
  return useSyncExternalStore(subscribe, read, () => "GHS");
}
