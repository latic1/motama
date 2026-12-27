// Shapes of the text the owner edits in the admin (policies, size charts, home
// page, story, contact details) and of the exchange-rate settings. Shared by
// the shop, the admin and the server, so nothing here may touch the database.

import type { Currency } from "./currency";

export type PolicySection = { heading: string; paragraphs: string[]; list: string[] };
export type Policy = { slug: string; title: string; intro: string; sections: PolicySection[]; updatedAt: string };

/** One size, with body measurements in inches (centimetres are worked out). */
export type ChartRow = { label: string; uk: string; us: string; bust: number; waist: number; hips: number };
export type MeasuringTip = { name: string; how: string };
export type SizeChart = { rows: ChartRow[]; tips: MeasuringTip[] };
export type ChartId = "women" | "men";

export type HomeSectionId = "hero" | "products" | "collections" | "new" | "perks";
export type Perk = { title: string; body: string };

export type HomeContent = {
  heroImage: string;
  heroAlt: string;
  sections: { id: HomeSectionId; label: string; visible: boolean }[];
  newCollectionLabel: string;
  perks: Perk[];
};

export type StoryContent = {
  nameOrigin: string;
  nameMeaning: string;
  groupName: string;
  groupLocation: string;
  groupMembers: string;
  groupSince: string;
  founderName: string;
  founderRole: string;
  /** Paragraphs separated by an empty line. */
  founderStory: string;
  commitments: { title: string; body: string }[];
};

export type SocialKey = "facebook" | "instagram" | "tiktok" | "x" | "youtube";

export type SiteInfo = {
  email: string;
  phone: string;
  whatsapp: string;
  announcement: { on: boolean; text: string };
  socials: Record<SocialKey, string>;
};

export type SiteContent = {
  policies: Policy[];
  sizeCharts: Record<ChartId, SizeChart>;
  home: HomeContent;
  story: StoryContent;
  site: SiteInfo;
};

export type ContentKey = keyof SiteContent;
export const CONTENT_KEYS: ContentKey[] = ["policies", "sizeCharts", "home", "story", "site"];

/** Order emails the owner can switch on and off (Admin → Settings → Messages to customers). */
export const ORDER_EMAILS = ["orderPlaced", "paymentConfirmed", "shipped", "delivered", "refunded", "cancelled"] as const;
export type OrderEmail = (typeof ORDER_EMAILS)[number];
export type MessageSettings = {
  email: Record<OrderEmail, boolean>;
  /** Email the shop's own address about each new website order. */
  ownerNewOrder: boolean;
};
export const DEFAULT_MESSAGES: MessageSettings = {
  email: { orderPlaced: true, paymentConfirmed: true, shipped: true, delivered: false, refunded: true, cancelled: true },
  ownerNewOrder: true,
};

export type ForeignCurrency = Exclude<Currency, "GHS">;
export const FOREIGN: ForeignCurrency[] = ["USD", "GBP", "EUR"];

/** How cedi prices are shown in other currencies. */
export type ShopRates = {
  /** Cedis for one unit, e.g. 15.4 for US$1. */
  cedisPer: Record<Currency, number>;
  /** Converted prices are rounded up to a multiple of this (1, 5 or 10). */
  roundTo: Record<Currency, number>;
  /** Added to converted prices to cover conversion fees and rate changes. */
  bufferPercent: number;
  /** When the owner last saved the rates; null while they're the built-in samples. */
  updatedAt: string | null;
};

/** What a page needs to show one size chart: measurements in inches and cm. */
export type ChartView = {
  title: string;
  measures: [string, string, string];
  rows: { label: string; uk: string; us: string; bust: [number, number]; waist: [number, number]; hips: [number, number] }[];
  tips: MeasuringTip[];
};

const pair = (inches: number): [number, number] => [inches, Math.round(inches * 2.54)];

export function chartView(id: ChartId, chart: SizeChart): ChartView {
  return {
    title: id === "women" ? "Women" : "Men",
    measures: id === "women" ? ["Bust", "Waist", "Hips"] : ["Chest", "Waist", "Hips"],
    rows: chart.rows.map((r) => ({ label: r.label, uk: r.uk, us: r.us, bust: pair(r.bust), waist: pair(r.waist), hips: pair(r.hips) })),
    tips: chart.tips,
  };
}

/** Text with empty lines between paragraphs, as a list of paragraphs. */
export const paragraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
