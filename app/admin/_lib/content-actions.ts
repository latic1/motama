"use server";

import { eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { getDb } from "../../db";
import { exchangeRates, siteContent } from "../../db/schema";
import { CONTENT_TAG, CURRENCY_KEY, MESSAGES_KEY, type CurrencyExtras } from "../../lib/content";
import { defaultContent } from "../../lib/content-defaults";
import { normalizePhotoPublicUrl } from "../../lib/photo-public-url";
import {
  FOREIGN,
  ORDER_EMAILS,
  type ChartRow,
  type ContentKey,
  type HomeContent,
  type MessageSettings,
  type Policy,
  type SiteContent,
  type SiteInfo,
  type SizeChart,
  type StoryContent,
} from "../../lib/content-types";
import { MAX_PHOTO_BYTES, PHOTO_TYPES, photoUploadLink, type PhotoType } from "../../lib/storage";
import { requireOwner } from "./owner";

// Saving the shop's wording (Admin → Content) and exchange rates and which emails are sent
// (Admin → Settings). Every action checks the owner is signed in, and
// cleans what it's given: anyone can call a server action directly.

type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = <T,>(v: unknown, max: number, each: (x: unknown) => T) => (Array.isArray(v) ? v.slice(0, max).map(each) : []);
const lines = (v: unknown, max: number, maxLength: number) =>
  list(v, max, (x) => text(x, maxLength)).filter(Boolean);
const inches = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 200 ? Math.round(n * 10) / 10 : 0;
};

async function save(key: ContentKey | typeof MESSAGES_KEY, value: unknown) {
  await getDb()
    .insert(siteContent)
    .values({ key, value })
    .onConflictDoUpdate({ target: siteContent.key, set: { value, updatedAt: new Date() } });
}

function done(): Result {
  updateTag(CONTENT_TAG);
  refresh();
  return { ok: true };
}

function failed(what: string, e: unknown) {
  console.error(`${what} failed`, e);
  return fail("Couldn't save just now. Try again in a moment.");
}

// ---- Policies ----------------------------------------------------------------

/** Saves one policy page; the others stay as they are. */
export async function savePolicy(input: Policy): Promise<Result> {
  await requireOwner();
  if (!isObject(input)) return fail("Something in this page couldn't be read.");
  const slugs = defaultContent().policies.map((p) => p.slug);
  if (!slugs.includes(input.slug)) return fail("This page isn't one of the shop's policy pages.");
  const title = text(input.title, 120);
  if (!title) return fail("Give the page a title.");
  const policy: Policy = {
    slug: input.slug,
    title,
    intro: text(input.intro, 2000),
    sections: list(input.sections, 40, (s) => {
      const o = isObject(s) ? s : {};
      return { heading: text(o.heading, 200), paragraphs: lines(o.paragraphs, 40, 5000), list: lines(o.list, 60, 1000) };
    }).filter((s) => s.heading || s.paragraphs.length || s.list.length),
    updatedAt: new Date().toISOString(),
  };
  try {
    // The saved list is locked while this page is swapped in, so two pages saved
    // at once both stick. Pages never saved keep the built-in wording.
    await getDb().transaction(async (tx) => {
      await tx.insert(siteContent).values({ key: "policies", value: [] }).onConflictDoNothing();
      const [row] = await tx.select().from(siteContent).where(eq(siteContent.key, "policies")).for("update");
      const saved = Array.isArray(row?.value) ? (row.value as Policy[]) : [];
      const value = [...saved.filter((p) => p?.slug !== policy.slug), policy];
      await tx.update(siteContent).set({ value, updatedAt: new Date() }).where(eq(siteContent.key, "policies"));
    });
    return done();
  } catch (e) {
    return failed("savePolicy", e);
  }
}

// ---- Size charts ---------------------------------------------------------------

function chart(v: unknown): SizeChart {
  const o = isObject(v) ? v : {};
  return {
    rows: list(o.rows, 40, (r): ChartRow => {
      const x = isObject(r) ? r : {};
      return { label: text(x.label, 30), uk: text(x.uk, 30), us: text(x.us, 30), bust: inches(x.bust), waist: inches(x.waist), hips: inches(x.hips) };
    }).filter((r) => r.label || r.uk || r.us),
    tips: list(o.tips, 10, (t) => {
      const x = isObject(t) ? t : {};
      return { name: text(x.name, 60), how: text(x.how, 500) };
    }).filter((t) => t.name || t.how),
  };
}

export async function saveSizeCharts(input: SiteContent["sizeCharts"]): Promise<Result> {
  await requireOwner();
  if (!isObject(input)) return fail("Something in the charts couldn't be read.");
  const value = { women: chart(input.women), men: chart(input.men) };
  try {
    await save("sizeCharts", value);
    return done();
  } catch (e) {
    return failed("saveSizeCharts", e);
  }
}

// ---- Home page -----------------------------------------------------------------

/** The shop's own pictures, or a photo uploaded here for the home page. */
function heroImage(v: unknown) {
  const url = text(v, 500);
  if (/^\/images\/[\w-]+(\/[\w-]+)*\.(webp|jpe?g|png|avif)$/i.test(url)) return url;
  const base = normalizePhotoPublicUrl(process.env.R2_PUBLIC_URL);
  let candidate: string | undefined;
  try {
    candidate = normalizePhotoPublicUrl(url);
  } catch {
    return null;
  }
  const homePrefix = base ? `${base}/home/` : "";
  if (homePrefix && candidate?.startsWith(homePrefix) && /^[\w-]+\.(webp|jpe?g|png|avif)$/i.test(candidate.slice(homePrefix.length))) {
    return candidate;
  }
  return null;
}

export async function saveHome(input: HomeContent): Promise<Result> {
  await requireOwner();
  if (!isObject(input)) return fail("Something on this page couldn't be read.");
  const image = heroImage(input.heroImage);
  if (!image) return fail("The big photo couldn't be used. Upload it again.");
  const defaults = defaultContent().home;
  const known = new Map(defaults.sections.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const sections = list(input.sections, 10, (s) => (isObject(s) ? s : {}))
    .filter((s) => known.has(s.id as never) && !seen.has(String(s.id)) && seen.add(String(s.id)))
    .map((s) => ({ ...known.get(s.id as never)!, visible: s.visible !== false }));
  for (const s of defaults.sections) if (!seen.has(s.id)) sections.push(s);
  const value: HomeContent = {
    heroImage: image,
    heroAlt: text(input.heroAlt, 300),
    sections,
    newCollectionLabel: text(input.newCollectionLabel, 40),
    perks: list(input.perks, 4, (p) => {
      const x = isObject(p) ? p : {};
      return { title: text(x.title, 80), body: text(x.body, 300) };
    }),
  };
  try {
    // Earlier photos stay in storage: another open draft may still publish one.
    await save("home", value);
    return done();
  } catch (e) {
    return failed("saveHome", e);
  }
}

/** A link to upload the home page's big photo straight to storage. */
export async function getHomePhotoUploadLink(type: string, size: number) {
  await requireOwner();
  if (!(type in PHOTO_TYPES)) return fail("Use a JPG, PNG, WebP or AVIF photo.");
  if (!(size > 0) || size > MAX_PHOTO_BYTES) return fail("Photos must be under 15 MB.");
  try {
    const link = await photoUploadLink("home", type as PhotoType);
    return { ok: true as const, uploadUrl: link.uploadUrl, url: link.publicUrl };
  } catch (e) {
    console.error("getHomePhotoUploadLink failed", e);
    return fail("Photo storage isn't available just now.");
  }
}

// ---- Story pages ---------------------------------------------------------------

export async function saveStory(input: StoryContent): Promise<Result> {
  await requireOwner();
  if (!isObject(input)) return fail("Something on this page couldn't be read.");
  const value: StoryContent = {
    nameOrigin: text(input.nameOrigin, 80),
    nameMeaning: text(input.nameMeaning, 200),
    groupName: text(input.groupName, 120),
    groupLocation: text(input.groupLocation, 120),
    groupMembers: text(input.groupMembers, 40),
    groupSince: text(input.groupSince, 40),
    founderName: text(input.founderName, 120),
    founderRole: text(input.founderRole, 120),
    founderStory: text(input.founderStory, 10000),
    commitments: list(input.commitments, 12, (c) => {
      const x = isObject(c) ? c : {};
      return { title: text(x.title, 120), body: text(x.body, 1000) };
    }).filter((c) => c.title || c.body),
  };
  try {
    await save("story", value);
    return done();
  } catch (e) {
    return failed("saveStory", e);
  }
}

// ---- Contact and social --------------------------------------------------------

const phone = (v: unknown) => text(v, 30).replace(/[^\d+\s()-]/g, "");

export async function saveSite(input: SiteInfo): Promise<Result> {
  await requireOwner();
  if (!isObject(input)) return fail("Something on this page couldn't be read.");
  const email = text(input.email, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter the email address customers should write to.");
  const socialsIn: Record<string, unknown> = isObject(input.socials) ? input.socials : {};
  const socials = {} as SiteInfo["socials"];
  for (const key of ["facebook", "instagram", "tiktok", "x", "youtube"] as const) {
    const url = text(socialsIn[key], 300);
    if (url && !/^https:\/\/[^\s/]+\.[^\s]+$/i.test(url)) return fail(`The ${key === "x" ? "X" : key} link should start with https://`);
    socials[key] = url;
  }
  const announcement: Record<string, unknown> = isObject(input.announcement) ? input.announcement : {};
  const value: SiteInfo = {
    email,
    phone: phone(input.phone),
    whatsapp: phone(input.whatsapp),
    announcement: { on: announcement.on === true, text: text(announcement.text, 200) },
    socials,
  };
  if (value.announcement.on && !value.announcement.text) return fail("Write the announcement, or switch it off.");
  try {
    await save("site", value);
    return done();
  } catch (e) {
    return failed("saveSite", e);
  }
}

// ---- Messages to customers -----------------------------------------------------

export async function saveMessages(input: MessageSettings): Promise<Result> {
  await requireOwner();
  if (!isObject(input) || !isObject(input.email)) return fail("Something in these settings couldn't be read.");
  const email: Record<string, unknown> = input.email;
  const value: MessageSettings = {
    email: Object.fromEntries(ORDER_EMAILS.map((e) => [e, email[e] === true])) as MessageSettings["email"],
    ownerNewOrder: input.ownerNewOrder === true,
  };
  try {
    await save(MESSAGES_KEY, value);
    return done();
  } catch (e) {
    return failed("saveMessages", e);
  }
}

// ---- Currencies ----------------------------------------------------------------

export type CurrencyInput = { currencies: { code: string; rate: number; roundTo: number }[]; bufferPercent: number };

export async function saveCurrencies(input: CurrencyInput): Promise<Result> {
  await requireOwner();
  if (!isObject(input) || !Array.isArray(input.currencies)) return fail("Something in the rates couldn't be read.");
  const buffer = Number(input.bufferPercent);
  if (!Number.isFinite(buffer) || buffer < 0 || buffer > 20) return fail("Keep the safety margin between 0% and 20%.");
  const extras: CurrencyExtras = { roundTo: {}, bufferPercent: Math.round(buffer * 10) / 10 };
  const rates: { code: (typeof FOREIGN)[number]; rate: number }[] = [];
  for (const code of FOREIGN) {
    const c = input.currencies.find((x) => isObject(x) && x.code === code);
    const rate = Number(c?.rate);
    if (!c || !Number.isFinite(rate) || rate <= 0 || rate > 10000) return fail(`Enter how many cedis make ${code === "USD" ? "US$1" : code === "GBP" ? "£1" : "€1"}.`);
    rates.push({ code, rate: Math.round(rate * 10000) / 10000 });
    extras.roundTo[code] = [1, 5, 10].includes(Number(c.roundTo)) ? Number(c.roundTo) : 1;
  }
  try {
    await getDb().transaction(async (tx) => {
      for (const r of rates) {
        await tx
          .insert(exchangeRates)
          .values({ code: r.code, cedisPerUnit: r.rate, override: null })
          .onConflictDoUpdate({ target: exchangeRates.code, set: { cedisPerUnit: r.rate, override: null, updatedAt: new Date() } });
      }
      await tx
        .insert(siteContent)
        .values({ key: CURRENCY_KEY, value: extras })
        .onConflictDoUpdate({ target: siteContent.key, set: { value: extras, updatedAt: new Date() } });
    });
    return done();
  } catch (e) {
    return failed("saveCurrencies", e);
  }
}
