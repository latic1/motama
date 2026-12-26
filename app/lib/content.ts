import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { CONTACT_EMAIL } from "../data/contact";
import { getDb } from "../db";
import { exchangeRates, siteContent } from "../db/schema";
import { defaultContent } from "./content-defaults";
import { DEFAULT_RATES } from "./rates";
import { CONTENT_KEYS, DEFAULT_MESSAGES, FOREIGN, type ContentKey, type MessageSettings, type ShopRates, type SiteContent } from "./content-types";

// The owner's wording and exchange rates, read from the database. Anything not
// saved yet falls back to the built-in copy (content-defaults.ts). Cached until
// the admin saves (content-actions.ts calls updateTag(CONTENT_TAG)).

export const CONTENT_TAG = "content";

/** site_content key for rounding and the safety margin; the rates themselves are in exchange_rates. */
export const CURRENCY_KEY = "currency";
export type CurrencyExtras = { roundTo: Partial<ShopRates["roundTo"]>; bufferPercent: number };

/** site_content key for which emails are sent. */
export const MESSAGES_KEY = "messages";

export type ShopContent = { content: SiteContent; rates: ShopRates; messages: MessageSettings };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** A saved area on top of the built-in one, so fields added later still have a value. */
function merge(content: SiteContent, key: ContentKey, saved: unknown) {
  const base = content[key];
  if (key === "policies") {
    if (!Array.isArray(saved)) return;
    const bySlug = new Map((saved as SiteContent["policies"]).map((p) => [p.slug, p]));
    // Only the shop's own policy pages, in their usual order.
    content.policies = content.policies.map((p) => ({ ...p, ...bySlug.get(p.slug) }));
    return;
  }
  if (!isObject(saved)) return;
  if (key === "home") {
    const home = { ...content.home, ...(saved as Partial<SiteContent["home"]>) };
    const known = new Map(content.home.sections.map((s) => [s.id, s]));
    const kept = (home.sections ?? []).filter((s) => known.has(s.id));
    home.sections = [...kept, ...content.home.sections.filter((s) => !kept.some((k) => k.id === s.id))];
    content.home = home;
    return;
  }
  if (key === "sizeCharts") {
    const s = saved as Partial<SiteContent["sizeCharts"]>;
    content.sizeCharts = { women: s.women ?? content.sizeCharts.women, men: s.men ?? content.sizeCharts.men };
    return;
  }
  if (key === "site") {
    const s = saved as Partial<SiteContent["site"]>;
    content.site = {
      ...content.site,
      ...s,
      announcement: { ...content.site.announcement, ...s.announcement },
      socials: { ...content.site.socials, ...s.socials },
    };
    return;
  }
  (content as Record<ContentKey, unknown>)[key] = { ...(base as object), ...saved };
}

export async function getShopContent(): Promise<ShopContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("max");

  const db = getDb();
  const [rows, rateRows] = await Promise.all([db.select().from(siteContent), db.select().from(exchangeRates)]);

  const content = defaultContent();
  for (const row of rows) {
    if ((CONTENT_KEYS as string[]).includes(row.key)) merge(content, row.key as ContentKey, row.value);
  }

  // The built-in policy wording names the placeholder address: show the real one.
  if (content.site.email && content.site.email !== CONTACT_EMAIL) {
    const swap = (t: string) => t.replaceAll(CONTACT_EMAIL, content.site.email);
    content.policies = content.policies.map((p) => ({
      ...p,
      intro: swap(p.intro),
      sections: p.sections.map((s) => ({ ...s, heading: swap(s.heading), paragraphs: s.paragraphs.map(swap), list: s.list.map(swap) })),
    }));
  }

  const rates: ShopRates = {
    cedisPer: { ...DEFAULT_RATES.cedisPer },
    roundTo: { ...DEFAULT_RATES.roundTo },
    bufferPercent: DEFAULT_RATES.bufferPercent,
    updatedAt: null,
  };
  for (const r of rateRows) {
    const rate = r.override ?? r.cedisPerUnit;
    if (r.code === "GHS" || !Number.isFinite(rate) || rate <= 0) continue;
    rates.cedisPer[r.code] = rate;
    const at = r.updatedAt.toISOString();
    if (!rates.updatedAt || at > rates.updatedAt) rates.updatedAt = at;
  }
  const extras = rows.find((r) => r.key === CURRENCY_KEY)?.value as CurrencyExtras | undefined;
  if (extras) {
    if (Number.isFinite(extras.bufferPercent)) rates.bufferPercent = extras.bufferPercent;
    for (const code of FOREIGN) {
      const step = extras.roundTo?.[code];
      if (step && Number.isFinite(step) && step > 0) rates.roundTo[code] = step;
    }
  }
  const saved = rows.find((r) => r.key === MESSAGES_KEY)?.value as Partial<MessageSettings> | undefined;
  const messages: MessageSettings = {
    email: { ...DEFAULT_MESSAGES.email, ...saved?.email },
    ownerNewOrder: saved?.ownerNewOrder ?? DEFAULT_MESSAGES.ownerNewOrder,
  };
  return { content, rates, messages };
}
