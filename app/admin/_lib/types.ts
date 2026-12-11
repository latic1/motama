// Shapes of everything the admin edits. They mirror the database tables
// (Neon + Drizzle). Content shapes are shared with the shop: see content-types.ts.

import type { HomeContent, Policy, SiteContent, SiteInfo, StoryContent } from "../../lib/content-types";
export type { ChartRow, Policy, PolicySection } from "../../lib/content-types";

export type ProductStatus = "live" | "draft" | "archived";
export type Gender = "women" | "men" | "unisex";
export type SizeChartId = "women" | "men" | "none";

export type Faq = { q: string; a: string };

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  status: ProductStatus;
  category: string;
  gender: Gender;
  description: string;
  fitNote: string;
  photos: { src: string; alt: string }[];
  /** Price in cedis. Other currencies are worked out from it. */
  price: number;
  /** Sale price in cedis; the regular price is shown crossed out. */
  salePrice: number | null;
  sizes: string[];
  sizeChart: SizeChartId;
  trackStock: boolean;
  /** Only used when trackStock is on. */
  stock: number;
  lowStockAt: number;
  /** Only used when trackStock is off: switched by hand. */
  soldOut: boolean;
  collectionIds: string[];
  care: string[] | null; // null = use the shop's default care
  faqs: Faq[];
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
};

export type Collection = {
  id: string;
  name: string;
  slug: string;
  description: string;
  visible: boolean;
  onHome: boolean;
  productIds: string[];
};

export type PaymentStatus = "awaiting" | "paid" | "partly-refunded" | "refunded" | "unpaid";
export type OrderStage = "new" | "confirmed" | "packed" | "shipped" | "delivered";
export type OrderSource = "website" | "whatsapp" | "instagram" | "market" | "phone";

export type OrderItem = {
  productId: string;
  name: string;
  photo: string;
  size: string;
  qty: number;
  /** Price per item in cedis, kept as it was when ordered. */
  price: number;
  note?: string;
};

export type TimelineEntry = { at: string; text: string; by?: string };

export type Order = {
  id: string;
  number: number;
  createdAt: string;
  source: OrderSource;
  customerId: string;
  items: OrderItem[];
  discount: number;
  delivery: number;
  duties: number;
  /** Currency the customer browsed in, and the rate on the day. */
  shownCurrency: CurrencyCode;
  shownRate: number;
  payment: {
    /** Not known until the order is paid, for orders from the website. */
    method: "momo" | "card" | "momo-manual" | "cash" | null;
    status: PaymentStatus;
    reference: string;
    refunded: number;
  };
  stage: OrderStage;
  cancelled: boolean;
  /** Empty when collected in person, or the zone has since been deleted. */
  zoneId: string;
  address: {
    name: string;
    phone: string;
    line1: string;
    city: string;
    region: string;
    country: string;
    gps: string;
    landmark: string;
  };
  tracking: string;
  notes: TimelineEntry[];
  timeline: TimelineEntry[];
};

export type Customer = {
  id: string;
  name: string;
  whatsapp: string;
  email: string;
  country: string;
  joinedAt: string;
  promoOptIn: { on: boolean; at: string | null };
  tags: string[];
  notes: string;
  currency: CurrencyCode;
};

export type CurrencyCode = "GHS" | "USD" | "GBP" | "EUR";

export type CurrencySetting = {
  code: Exclude<CurrencyCode, "GHS">;
  /** Cedis per one unit, e.g. 1 US$ = GH₵ 15.40, as the owner set it. */
  rate: number;
  /** Not used yet: kept for a daily rate feed, where it would replace the day's rate. */
  override: number | null;
  roundTo: number;
};

export type DeliveryZone = {
  id: string;
  name: string;
  abroad: boolean;
  /** Ghana regions, or countries for zones abroad. */
  places: string[];
  price: number;
  freeOver: number | null;
  time: string;
  /** Import duties added to delivery, as % of the order (zones abroad). */
  dutiesPercent: number;
};


export type NotificationEvent = "orderPlaced" | "paymentConfirmed" | "shipped" | "delivered" | "refunded" | "signInCode";
export type Channel = "whatsapp" | "sms" | "email";

export type AdminState = {
  version: number;
  products: AdminProduct[];
  collections: Collection[];
  orders: Order[];
  customers: Customer[];
  policies: Policy[];
  sizeCharts: SiteContent["sizeCharts"];
  home: HomeContent;
  story: StoryContent;
  site: SiteInfo;
  settings: {
    currencies: CurrencySetting[];
    bufferPercent: number;
    /** When the owner last saved the rates; null while they're the built-in samples. */
    ratesUpdatedAt: string | null;
    zones: DeliveryZone[];
    payments: {
      provider: "paystack" | "hubtel" | null;
      momoNetworks: { mtn: boolean; telecel: boolean; airteltigo: boolean };
      cards: boolean;
      manualMomo: { on: boolean; number: string; name: string };
    };
    notifications: Record<NotificationEvent, Record<Channel, boolean>>;
    ownerAlerts: { whatsapp: boolean; email: boolean };
    owner: { name: string; email: string; phone: string };
  };
};
