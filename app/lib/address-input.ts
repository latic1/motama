import "server-only";

import { REGIONS } from "../components/account/regions";

// Checks an address sent from a form. Anyone can call a server action
// directly, so nothing here trusts the browser.

export type AddressInput = {
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  country: string;
};

const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** The cleaned address, or an error message. */
export function readAddressInput(raw: unknown, countries: string[]): AddressInput | string {
  const r = (raw ?? {}) as Record<string, unknown>;
  const a: AddressInput = {
    fullName: text(r.fullName, 120),
    phone: text(r.phone, 40),
    line1: text(r.line1),
    line2: text(r.line2),
    city: text(r.city, 120),
    region: text(r.region, 120),
    country: text(r.country, 80),
  };
  if (!a.fullName || !a.line1 || !a.city || !a.phone) return "Please fill in your name, address, town or city, and phone.";
  if (!countries.includes(a.country)) return `We don't deliver to ${a.country || "that country"} yet.`;
  if (a.country === "Ghana" && !REGIONS.includes(a.region)) return "Please choose your region.";
  return a;
}
