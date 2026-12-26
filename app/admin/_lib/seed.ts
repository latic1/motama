// Sample data for the admin preview, used until the database's records load.
// Products come from the shop's files in app/data, content from the shop's
// built-in wording; orders and customers are invented. None of it is real.

import {
  allProducts,
  defaultSizes,
  getDetails,
  menProducts,
  productPhotos,
  womenProducts,
} from "../../data/products";
import { defaultContent } from "../../lib/content-defaults";
import { DEFAULT_RATES } from "../../lib/rates";
import type {
  AdminProduct,
  AdminState,
  Collection,
  Customer,
  Order,
  OrderItem,
  OrderStage,
  PaymentStatus,
  TimelineEntry,
} from "./types";

/** The day the sample orders are dated from. The admin itself uses the real date (use-now.ts). */
const TODAY = "2026-12-04T10:00:00Z";

export const GHANA_REGIONS = [
  "Ahafo",
  "Ashanti",
  "Bono",
  "Bono East",
  "Central",
  "Eastern",
  "Greater Accra",
  "North East",
  "Northern",
  "Oti",
  "Savannah",
  "Upper East",
  "Upper West",
  "Volta",
  "Western",
  "Western North",
];

// Real catalogue minus the Kilentar demo items (another brand's products).
const shopProducts = allProducts.filter((p) => !p.slug.startsWith("kilentar-"));
const menSlugs = new Set(menProducts.map((p) => p.slug));
const womenSlugs = new Set(womenProducts.map((p) => p.slug));

/** The shop's sample prices are already in cedis. */
const toCedis = (cedis: number) => cedis;

const products: AdminProduct[] = shopProducts.map((p, i) => {
  const details = getDetails(p.slug);
  const men = menSlugs.has(p.slug);
  const track = i % 4 !== 3;
  return {
    id: `p${i + 1}`,
    slug: p.slug,
    name: p.name,
    status: i === 5 ? "draft" : "live",
    category: details?.category ?? (men ? "Men's tops" : "Women's tops"),
    gender: men ? "men" : "women",
    description: details?.description ?? "",
    fitNote: details?.fitNote ?? "",
    photos: productPhotos(p.slug).map((src) => ({ src, alt: p.name })),
    price: p.compareAt ? toCedis(p.compareAt) : toCedis(p.price),
    salePrice: p.compareAt ? toCedis(p.price) : null,
    sizes: details?.sizes ?? (men ? ["S", "M", "L", "XL"] : defaultSizes),
    sizeChart: men ? "men" : "women",
    trackStock: track,
    stock: track ? [6, 2, 0, 11, 4, 1, 8, 3][i % 8] : 0,
    lowStockAt: 2,
    soldOut: false,
    collectionIds: [men ? "c-men" : "c-women", ...(i % 3 === 0 ? ["c-new"] : [])],
    care: details?.care ?? null,
    faqs: details?.faqs ?? [],
    seoTitle: "",
    seoDescription: "",
    updatedAt: `2026-11-${String(10 + (i % 18)).padStart(2, "0")}T09:00:00Z`,
  };
});

const collections: Collection[] = [
  {
    id: "c-women",
    name: "Women",
    slug: "women",
    description: "Dresses, tops and trousers cut from handwoven cloth.",
    visible: true,
    onHome: true,
    productIds: products.filter((p) => womenSlugs.has(p.slug) || p.gender === "women").map((p) => p.id),
  },
  {
    id: "c-men",
    name: "Men",
    slug: "men",
    description: "Shirts, smocks and jackets in strip-woven cotton.",
    visible: true,
    onHome: true,
    productIds: products.filter((p) => p.gender === "men").map((p) => p.id),
  },
  {
    id: "c-new",
    name: "New collection",
    slug: "new-collection",
    description: "The next drop. Hidden from the shop until launch day.",
    visible: false,
    onHome: false,
    productIds: products.filter((_, i) => i % 3 === 0).map((p) => p.id),
  },
];

const customers: Customer[] = [
  ["Ama Mensah", "+233 24 412 7781", "ama.mensah@example.com", "Ghana", "GHS", true, ["Repeat buyer"]],
  ["Abdul-Rahman Iddrisu", "+233 20 655 0192", "", "Ghana", "GHS", false, []],
  ["Efua Boateng", "+44 7700 900412", "efua.b@example.co.uk", "United Kingdom", "GBP", true, ["Abroad"]],
  ["Kwame Asante", "+233 55 908 3324", "kwame.asante@example.com", "Ghana", "GHS", true, []],
  ["Salamatu Alhassan", "+233 24 881 2290", "", "Ghana", "GHS", false, ["Repeat buyer"]],
  ["Nana Yaa Owusu", "+1 202 555 0147", "nanayaa@example.com", "United States", "USD", false, ["Abroad"]],
  ["Akosua Darko", "+49 151 2345 6789", "akosua.d@example.de", "Germany", "EUR", true, ["Abroad"]],
  ["Fatima Seidu", "+233 27 300 4471", "fatima.seidu@example.com", "Ghana", "GHS", true, []],
].map(([name, whatsapp, email, country, currency, optIn, tags], i) => ({
  id: `u${i + 1}`,
  name: name as string,
  whatsapp: whatsapp as string,
  email: email as string,
  country: country as string,
  joinedAt: `2026-${String(6 + (i % 5)).padStart(2, "0")}-${String(3 + i * 3).padStart(2, "0")}T12:00:00Z`,
  promoOptIn: { on: optIn as boolean, at: optIn ? `2026-${String(6 + (i % 5)).padStart(2, "0")}-${String(3 + i * 3).padStart(2, "0")}T12:00:00Z` : null },
  tags: tags as string[],
  notes: i === 0 ? "Prefers delivery after 4pm. Bought the same dress in two colours." : "",
  currency: currency as Customer["currency"],
}));

const addressFor = (c: Customer, i: number): Order["address"] => {
  const ghana = c.country === "Ghana";
  const places = [
    { city: "Tamale", region: "Northern", gps: "NT-0123-4567", landmark: "Behind Total filling station, Lamashegu" },
    { city: "Accra", region: "Greater Accra", gps: "GA-183-8164", landmark: "Opposite the Shell, Spintex Road" },
    { city: "Kumasi", region: "Ashanti", gps: "AK-039-5028", landmark: "Near Asokwa police station" },
    { city: "Bolgatanga", region: "Upper East", gps: "UB-0042-1180", landmark: "Next to the market lorry park" },
  ];
  const p = places[i % places.length];
  return {
    name: c.name,
    phone: c.whatsapp,
    line1: ghana ? `House ${12 + i}, ${p.city}` : ["14 Peckham Rye", "2211 Georgia Ave NW", "Kastanienallee 30"][i % 3],
    city: ghana ? p.city : ({ "United Kingdom": "London", "United States": "Washington, DC", Germany: "Berlin" } as Record<string, string>)[c.country] ?? "",
    region: ghana ? p.region : "",
    country: c.country,
    gps: ghana ? p.gps : "",
    landmark: ghana ? p.landmark : "",
  };
};

const zoneFor = (c: Customer, region: string) =>
  c.country !== "Ghana"
    ? c.country === "United Kingdom"
      ? "z-uk"
      : c.country === "United States"
        ? "z-world"
        : "z-europe"
    : region === "Northern"
      ? "z-north"
      : region === "Greater Accra"
        ? "z-accra"
        : "z-other";

type OrderPlan = [customer: number, items: number[], stage: OrderStage, pay: PaymentStatus, daysAgo: number, cancelled?: boolean];
const plans: OrderPlan[] = [
  [0, [0, 3], "new", "paid", 0],
  [1, [7], "new", "awaiting", 0],
  [2, [2, 9], "confirmed", "paid", 1],
  [3, [12], "packed", "paid", 1],
  [4, [4], "new", "awaiting", 2],
  [5, [15, 1], "shipped", "paid", 3],
  [6, [8], "shipped", "paid", 4],
  [7, [10, 11], "delivered", "paid", 6],
  [0, [14], "delivered", "partly-refunded", 9],
  [3, [6], "confirmed", "refunded", 11, true],
  [4, [5, 13], "delivered", "paid", 15],
  [2, [16], "delivered", "paid", 22],
];

const rates = DEFAULT_RATES.cedisPer;

const orders: Order[] = plans.map(([ci, itemIdx, stage, pay, daysAgo, cancelled], i) => {
  const c = customers[ci];
  const items: OrderItem[] = itemIdx.map((pi, k) => {
    const p = products[pi % products.length];
    return {
      productId: p.id,
      name: p.name,
      photo: p.photos[0]?.src ?? "",
      size: p.sizes[(k + i) % p.sizes.length],
      qty: k === 0 && i % 5 === 2 ? 2 : 1,
      price: p.salePrice ?? p.price,
      note: i === 0 && k === 0 ? "Please make the sleeves 2cm shorter if possible." : undefined,
    };
  });
  const subtotal = items.reduce((n, it) => n + it.price * it.qty, 0);
  const address = addressFor(c, i);
  const zoneId = zoneFor(c, address.region);
  const abroad = c.country !== "Ghana";
  const day = new Date(Date.parse(TODAY) - daysAgo * 86400000 - i * 3600000).toISOString();
  const method = pay === "awaiting" ? "momo-manual" : abroad ? "card" : "momo";
  const timeline: TimelineEntry[] = [{ at: day, text: `Order placed on the ${i % 4 === 1 ? "WhatsApp chat" : "website"}` }];
  if (pay !== "awaiting") timeline.push({ at: day, text: method === "card" ? "Card payment received" : "Mobile Money payment received" });
  if (["confirmed", "packed", "shipped", "delivered"].includes(stage)) timeline.push({ at: day, text: "Order confirmed", by: "Owner" });
  if (["packed", "shipped", "delivered"].includes(stage)) timeline.push({ at: day, text: "Marked as packed", by: "Owner" });
  if (["shipped", "delivered"].includes(stage)) timeline.push({ at: day, text: "Marked as shipped", by: "Owner" });
  if (stage === "delivered") timeline.push({ at: day, text: "Marked as delivered", by: "Owner" });
  if (cancelled) timeline.push({ at: day, text: "Order cancelled and refunded in full", by: "Owner" });
  return {
    id: `o${i + 1}`,
    number: 1042 - i,
    createdAt: day,
    source: i % 4 === 1 ? "whatsapp" : "website",
    customerId: c.id,
    items,
    discount: i === 3 ? Math.round(subtotal * 0.1) : 0,
    delivery: abroad ? 450 : zoneId === "z-north" ? 30 : 60,
    duties: abroad ? Math.round(subtotal * 0.2) : 0,
    shownCurrency: c.currency,
    shownRate: rates[c.currency],
    payment: {
      method,
      status: pay,
      reference: pay === "awaiting" ? "" : `${method === "card" ? "PSK" : "MOMO"}-${(83920417 + i * 7331).toString()}`,
      refunded: pay === "refunded" ? subtotal : pay === "partly-refunded" ? 200 : 0,
    },
    stage,
    cancelled: !!cancelled,
    zoneId,
    address,
    tracking: stage === "shipped" || stage === "delivered" ? (abroad ? `DHL 41 2290 ${3300 + i}` : "VIP waybill 55821") : "",
    notes: i === 1 ? [{ at: day, text: "Customer will send MoMo from her sister's number.", by: "Owner" }] : [],
    timeline,
  };
});

export function seed(): AdminState {
  return {
    version: 2,
    products,
    collections,
    orders,
    customers,
    // The shop's built-in wording, as the shop shows it until the owner saves their own.
    ...defaultContent(),
    settings: {
      currencies: [
        { code: "USD", rate: rates.USD, override: null, roundTo: 1 },
        { code: "GBP", rate: rates.GBP, override: null, roundTo: 1 },
        { code: "EUR", rate: rates.EUR, override: null, roundTo: 1 },
      ],
      bufferPercent: DEFAULT_RATES.bufferPercent,
      ratesUpdatedAt: null,
      zones: [
        { id: "z-north", name: "Tamale and Northern", abroad: false, places: ["Northern", "Savannah", "North East"], price: 30, freeOver: 1500, time: "1–2 days", dutiesPercent: 0 },
        { id: "z-accra", name: "Accra and Tema", abroad: false, places: ["Greater Accra"], price: 60, freeOver: 1500, time: "2–3 days", dutiesPercent: 0 },
        { id: "z-other", name: "Other regions", abroad: false, places: GHANA_REGIONS.filter((r) => !["Northern", "Savannah", "North East", "Greater Accra"].includes(r)), price: 70, freeOver: null, time: "2–4 days, collect at the bus station", dutiesPercent: 0 },
        { id: "z-uk", name: "United Kingdom", abroad: true, places: ["United Kingdom"], price: 450, freeOver: null, time: "5–8 working days", dutiesPercent: 20 },
        { id: "z-europe", name: "Europe", abroad: true, places: ["Germany", "France", "Netherlands", "Italy", "Spain"], price: 520, freeOver: null, time: "6–10 working days", dutiesPercent: 22 },
        { id: "z-world", name: "Rest of the world", abroad: true, places: ["United States", "Canada"], price: 600, freeOver: null, time: "7–12 working days", dutiesPercent: 18 },
      ],
      payments: {
        provider: null,
        momoNetworks: { mtn: true, telecel: true, airteltigo: true },
        cards: true,
        manualMomo: { on: true, number: "", name: "" },
      },
      notifications: {
        signInCode: { whatsapp: true, sms: true, email: true },
        orderPlaced: { whatsapp: true, sms: true, email: true },
        paymentConfirmed: { whatsapp: true, sms: false, email: true },
        shipped: { whatsapp: true, sms: true, email: true },
        delivered: { whatsapp: true, sms: false, email: false },
        refunded: { whatsapp: true, sms: false, email: true },
      },
      ownerAlerts: { whatsapp: true, email: true },
      owner: { name: "", email: "", phone: "" },
    },
  };
}
