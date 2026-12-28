// Database tables, defined with Drizzle. Column names are written in camelCase
// here and stored in snake_case (see `casing` in index.ts and drizzle.config.ts).
//
// Money is stored as whole pesewas (GH₵1 = 100 pesewas) in integer columns, so
// sums never pick up rounding errors. Other currencies are worked out from it.
//
// To change the database: edit this file, then run
//   npm run db:generate   (writes a migration to /drizzle)
//   npm run db:migrate    (applies it, over the direct connection)
// Try migrations on a Neon branch before running them on production.
//
// Sign-in tables (user, session, account, verification, rate_limit) follow the
// layout Better Auth expects; see app/lib/auth.ts. customers.userId points at user.

import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// ---- Sign-in (Better Auth) --------------------------------------------------

/** Owner and staff can use the admin; everyone else is a customer. */
export const userRole = pgEnum("user_role", ["customer", "owner", "staff"]);

export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  /** Stored in lower case by Better Auth. */
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  role: userRole().notNull().default("customer"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text().primaryKey(),
    token: text().notNull().unique(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ipAddress: text(),
    userAgent: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.userId)],
);

/** How someone signs in. For email + password, `password` holds the hash (never the password). */
export const account = pgTable(
  "account",
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accountId: text().notNull(),
    providerId: text().notNull(),
    password: text(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.userId)],
);

/** Short-lived codes and links, such as password resets. */
export const verification = pgTable(
  "verification",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.identifier)],
);

export const adminInvitationStatus = pgEnum("admin_invitation_status", ["pending", "accepted", "revoked"]);

/** Email invitations for people who are allowed to use the admin. */
export const adminInvitation = pgTable(
  "admin_invitation",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    email: text().notNull(),
    role: userRole().notNull(),
    revision: integer().notNull().default(1),
    tokenHash: text().notNull(),
    status: adminInvitationStatus().notNull().default("pending"),
    invitedBy: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    acceptedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.email), index().on(t.tokenHash)],
);

export const adminInvitationDelivery = pgTable(
  "admin_invitation_delivery",
  {
    invitationId: text()
      .primaryKey()
      .references(() => adminInvitation.id, { onDelete: "cascade" }),
    attempts: integer().notNull().default(0),
    claimedUntil: timestamp({ withTimezone: true }),
    lastAttemptAt: timestamp({ withTimezone: true }),
    deliveredAt: timestamp({ withTimezone: true }),
    lastError: text(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.claimedUntil)],
);

/** Counts sign-in attempts, so guessing passwords is slowed down across all servers. */
export const rateLimit = pgTable("rate_limit", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint({ mode: "number" }).notNull(),
});

export const requestLimitEvent = pgTable(
  "request_limit_event",
  {
    id: text().primaryKey(),
    key: text().notNull(),
    createdAt: bigint({ mode: "number" }).notNull(),
  },
  (t) => [index().on(t.key), index().on(t.createdAt)],
);

// ---- Choices ----------------------------------------------------------------

export const productStatus = pgEnum("product_status", ["draft", "live", "archived"]);
export const productGender = pgEnum("product_gender", ["women", "men", "unisex"]);
export const sizeChartId = pgEnum("size_chart_id", ["women", "men", "none"]);
export const currencyCode = pgEnum("currency_code", ["GHS", "USD", "GBP", "EUR"]);
/** Where an order came from: the website, or a sale the owner records by hand. */
export const orderSource = pgEnum("order_source", ["website", "instagram", "whatsapp", "market", "phone"]);
export const orderStage = pgEnum("order_stage", ["new", "confirmed", "packed", "shipped", "delivered"]);
export const paymentStatus = pgEnum("payment_status", ["awaiting", "paid", "partly_refunded", "refunded", "unpaid"]);
export const paymentMethod = pgEnum("payment_method", ["momo", "card", "momo_manual", "cash"]);
export const orderEventKind = pgEnum("order_event_kind", ["timeline", "note"]);

// ---- Catalogue --------------------------------------------------------------

export type Faq = { q: string; a: string };

export const products = pgTable(
  "products",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    status: productStatus().notNull().default("draft"),
    category: text().notNull().default(""),
    gender: productGender().notNull().default("women"),
    description: text().notNull().default(""),
    fitNote: text().notNull().default(""),
    pricePesewas: integer().notNull(),
    /** When set, the product is on sale at this price and `pricePesewas` is shown crossed out. */
    salePricePesewas: integer(),
    sizes: text().array().notNull().default(sql`'{}'::text[]`),
    sizeChart: sizeChartId().notNull().default("women"),
    /** Stock is counted per product, not per size, and only when this is on. */
    trackStock: boolean().notNull().default(false),
    stock: integer().notNull().default(0),
    lowStockAt: integer().notNull().default(2),
    /** Switched by hand when stock isn't tracked. */
    soldOut: boolean().notNull().default(false),
    /** Null means "use the shop's default care instructions". */
    care: text().array(),
    faqs: jsonb().$type<Faq[]>().notNull().default([]),
    seoTitle: text().notNull().default(""),
    seoDescription: text().notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.status)],
);

export const productPhotos = pgTable(
  "product_photos",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text().notNull(),
    alt: text().notNull().default(""),
    /** 0 is the main photo. */
    position: integer().notNull().default(0),
  },
  (t) => [index().on(t.productId, t.position)],
);

export const collections = pgTable("collections", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  description: text().notNull().default(""),
  visible: boolean().notNull().default(true),
  onHome: boolean().notNull().default(false),
  position: integer().notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const productCollections = pgTable(
  "product_collections",
  {
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    collectionId: uuid()
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    position: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.collectionId, t.productId] }), index().on(t.productId)],
);

// ---- Customers --------------------------------------------------------------

export const customers = pgTable("customers", {
  id: uuid().primaryKey().defaultRandom(),
  /** The Better Auth user, for customers with an account. Empty for sales recorded by hand. */
  userId: text()
    .unique()
    .references(() => user.id, { onDelete: "set null" }),
  name: text().notNull(),
  /** Stored in lower case. Optional for sales recorded by hand. */
  email: text().unique(),
  phone: text().notNull().default(""),
  country: text().notNull().default(""),
  currency: currencyCode().notNull().default("GHS"),
  /** Agreed to marketing messages (promotions, cart reminders), and when. */
  promoOptIn: boolean().notNull().default(false),
  promoOptInAt: timestamp({ withTimezone: true }),
  tags: text().array().notNull().default(sql`'{}'::text[]`),
  notes: text().notNull().default(""),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const addresses = pgTable(
  "addresses",
  {
    id: uuid().primaryKey().defaultRandom(),
    customerId: uuid()
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    fullName: text().notNull(),
    phone: text().notNull().default(""),
    line1: text().notNull(),
    line2: text().notNull().default(""),
    city: text().notNull(),
    region: text().notNull().default(""),
    country: text().notNull(),
    /** Ghana Post GPS address, e.g. GA-123-4567. */
    gps: text().notNull().default(""),
    landmark: text().notNull().default(""),
    isDefault: boolean().notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.customerId)],
);

// ---- Delivery and currency settings -----------------------------------------

export const deliveryZones = pgTable("delivery_zones", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  abroad: boolean().notNull().default(false),
  /** Ghana regions, or countries for zones abroad. */
  places: text().array().notNull().default(sql`'{}'::text[]`),
  pricePesewas: integer().notNull(),
  freeOverPesewas: integer(),
  deliveryTime: text().notNull().default(""),
  /** Import duties added to delivery abroad, as a percentage of the order. */
  dutiesPercent: doublePrecision().notNull().default(0),
  position: integer().notNull().default(0),
});

export const exchangeRates = pgTable("exchange_rates", {
  code: currencyCode().primaryKey(),
  /** Cedis for one unit, e.g. 15.4 for US$1. */
  cedisPerUnit: doublePrecision().notNull(),
  /** When set, used instead of the daily rate. */
  override: doublePrecision(),
  updatedAt: updatedAt(),
});

// ---- Orders -----------------------------------------------------------------

/** The delivery address, copied onto the order so later edits don't change it. */
export type OrderAddress = {
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  region: string;
  country: string;
  gps?: string;
  landmark?: string;
};

export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** The order number customers see, starting at 1001. */
    number: integer().notNull().unique().generatedAlwaysAsIdentity({ startWith: 1001 }),
    customerId: uuid()
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    source: orderSource().notNull().default("website"),
    stage: orderStage().notNull().default("new"),
    cancelled: boolean().notNull().default(false),
    paymentMethod: paymentMethod(),
    paymentStatus: paymentStatus().notNull().default("awaiting"),
    paymentReference: text().notNull().default(""),
    refundedPesewas: integer().notNull().default(0),
    discountPesewas: integer().notNull().default(0),
    deliveryPesewas: integer().notNull().default(0),
    dutiesPesewas: integer().notNull().default(0),
    deliveryZoneId: uuid().references(() => deliveryZones.id, { onDelete: "set null" }),
    address: jsonb().$type<OrderAddress>().notNull(),
    /** The currency the customer shopped in, and its rate that day. */
    shownCurrency: currencyCode().notNull().default("GHS"),
    shownRate: doublePrecision().notNull().default(1),
    tracking: text().notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.customerId), index().on(t.createdAt)],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    /** Kept empty if the product is later deleted; name and photo below remain. */
    productId: uuid().references(() => products.id, { onDelete: "set null" }),
    name: text().notNull(),
    photoUrl: text().notNull().default(""),
    size: text().notNull(),
    qty: integer().notNull(),
    /** Price per item as it was when ordered. */
    pricePesewas: integer().notNull(),
    note: text().notNull().default(""),
  },
  (t) => [index().on(t.orderId), index().on(t.productId)],
);

/** What happened to an order (timeline) and the owner's private notes. */
export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    kind: orderEventKind().notNull().default("timeline"),
    text: text().notNull(),
    /** Who did it; empty for the system. */
    by: text().notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.orderId, t.createdAt)],
);

// ---- Editable content -------------------------------------------------------

/**
 * Text the owner edits in the admin that isn't a list of records: policies,
 * size charts, home page, our story, contact details, payment and message
 * settings. One row per area, e.g. key "policies" or "sizeCharts".
 */
export const siteContent = pgTable("site_content", {
  key: text().primaryKey(),
  value: jsonb().notNull(),
  updatedAt: updatedAt(),
});
