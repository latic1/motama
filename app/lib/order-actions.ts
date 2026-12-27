"use server";

import { and, asc, eq, inArray } from "drizzle-orm";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { getDb } from "../db";
import { addresses, orderEvents, orderItems, orders, productPhotos, products } from "../db/schema";
import { readAddressInput, type AddressInput } from "./address-input";
import { CATALOG_TAG } from "./catalog";
import { getShopContent } from "./content";
import type { Currency } from "./currency";
import { getSignedInCustomer } from "./customer";
import { getDeliveryZones } from "./delivery";
import { emailCustomerAboutOrder, emailOwnerNewOrder } from "./order-emails";
import { deliveryCharge, deliveryCountries, zoneFor } from "./delivery-types";

// Placing an order from the shop's checkout. Everything the browser sends is
// checked again here: the products must be live, in that size and in stock,
// and the prices, delivery and duties are worked out from the database, never
// taken from the browser. Stock comes off in the same transaction, so two
// shoppers can't both buy the last one.
//
// Payment isn't connected yet: orders start as "awaiting payment" and the
// owner marks them paid in the admin.

export type PlaceOrderInput = {
  items: { slug: string; size: string; qty: number; note?: string }[];
  /** A saved address of the customer's, or a new one (saved to their account if `save`). */
  address: { id: string } | { new: unknown; save: boolean };
  currency: Currency;
  /** Cedis per unit of `currency` that the shopper's prices were shown at. */
  shownRate: number;
  /** The total the shopper saw, in pesewas. If it no longer matches, nothing is ordered. */
  expectedTotalPesewas: number;
};

export type PlaceOrderResult =
  | { ok: true; number: number }
  /** `refresh`: the shop's information changed, so checkout should reload it. */
  | { ok: false; error: string; refresh?: boolean };

const MAX_QTY = 10;
const MAX_LINES = 30;

/** A problem found while checking the order; nothing is saved. */
class Problem extends Error {
  constructor(
    message: string,
    readonly refresh = false,
  ) {
    super(message);
  }
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const signedIn = await getSignedInCustomer();
  if (!signedIn) return { ok: false, error: "Please sign in to place your order." };
  const customerId = signedIn.customer.id;

  // The lines, as sent.
  const raw = Array.isArray(input?.items) ? input.items : [];
  if (raw.length === 0) return { ok: false, error: "Your cart is empty." };
  if (raw.length > MAX_LINES) return { ok: false, error: `Please order at most ${MAX_LINES} different items at once.` };
  const lines = raw.map((l) => ({
    slug: text(l?.slug, 200),
    size: text(l?.size, 30),
    qty: Number(l?.qty),
    note: text(l?.note, 500),
  }));
  if (lines.some((l) => !l.slug || !l.size || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY)) {
    return { ok: false, error: "Something in your cart couldn't be read. Please remove it and add it again." };
  }
  const { rates } = await getShopContent();
  const currency: Currency = Object.hasOwn(rates.cedisPer, input.currency) ? input.currency : "GHS";
  // The owner changed the exchange rate after checkout opened: the shopper's
  // US$/£/€ prices are out of date, so show them the new ones first.
  if (currency !== "GHS" && input.shownRate !== rates.cedisPer[currency]) {
    return { ok: false, error: "Exchange rates changed since you opened checkout. Please check the new prices and place your order again.", refresh: true };
  }

  const zones = await getDeliveryZones();
  const db = getDb();

  try {
    const result = await db.transaction(async (tx) => {
      // Where it's going.
      let address: AddressInput;
      let saveAddress = false;
      if ("id" in input.address) {
        const id = input.address.id;
        const [saved] = isUuid(id)
          ? await tx.select().from(addresses).where(and(eq(addresses.id, id), eq(addresses.customerId, customerId)))
          : [];
        if (!saved) throw new Problem("That address couldn't be found. Please choose another.", true);
        address = saved;
      } else {
        const checked = readAddressInput(input.address.new, deliveryCountries(zones));
        if (typeof checked === "string") throw new Problem(checked);
        address = checked;
        saveAddress = input.address.save === true;
      }
      const zone = zoneFor(zones, address.country, address.region);
      if (!zone) throw new Problem(`We don't deliver to ${address.region || address.country} yet.`, true);

      // The products, locked until this order is saved so stock can't be sold twice.
      const slugs = [...new Set(lines.map((l) => l.slug))];
      const rows = await tx.select().from(products).where(inArray(products.slug, slugs)).for("update");
      const bySlug = new Map(rows.map((p) => [p.slug, p]));
      const wanted = new Map<string, number>();
      for (const l of lines) {
        const p = bySlug.get(l.slug);
        if (!p || p.status !== "live") throw new Problem("Something in your cart is no longer available.", true);
        if (!p.sizes.includes(l.size)) throw new Problem(`${p.name} is no longer made in size ${l.size}.`, true);
        if (!p.trackStock && p.soldOut) throw new Problem(`${p.name} has sold out.`, true);
        wanted.set(p.id, (wanted.get(p.id) ?? 0) + l.qty);
      }
      for (const p of rows) {
        const qty = wanted.get(p.id) ?? 0;
        if (p.trackStock && qty > p.stock) {
          throw new Problem(
            p.stock <= 0 ? `${p.name} has sold out.` : `Only ${p.stock} of ${p.name} ${p.stock === 1 ? "is" : "are"} left.`,
            true,
          );
        }
      }

      // What it costs, from the database's prices.
      const priceOf = (p: (typeof rows)[number]) =>
        p.salePricePesewas !== null && p.salePricePesewas < p.pricePesewas ? p.salePricePesewas : p.pricePesewas;
      const itemsPesewas = lines.reduce((n, l) => n + priceOf(bySlug.get(l.slug)!) * l.qty, 0);
      const { deliveryPesewas, dutiesPesewas } = deliveryCharge(zone, itemsPesewas);
      const total = itemsPesewas + deliveryPesewas + dutiesPesewas;
      if (total !== input.expectedTotalPesewas) {
        throw new Problem("Prices or delivery changed since you opened checkout. Please check the new total and place your order again.", true);
      }

      const photos = await tx
        .select()
        .from(productPhotos)
        .where(inArray(productPhotos.productId, rows.map((p) => p.id)))
        .orderBy(asc(productPhotos.position));
      const photoOf = new Map<string, string>();
      for (const ph of photos) if (!photoOf.has(ph.productId)) photoOf.set(ph.productId, ph.url);

      const [order] = await tx
        .insert(orders)
        .values({
          customerId,
          source: "website",
          paymentStatus: "awaiting",
          deliveryPesewas,
          dutiesPesewas,
          deliveryZoneId: zone.id,
          address: {
            name: address.fullName,
            phone: address.phone,
            line1: address.line1,
            line2: address.line2,
            city: address.city,
            region: address.region,
            country: address.country,
          },
          shownCurrency: currency,
          shownRate: rates.cedisPer[currency],
        })
        .returning({ id: orders.id, number: orders.number });

      await tx.insert(orderItems).values(
        lines.map((l) => {
          const p = bySlug.get(l.slug)!;
          return {
            orderId: order.id,
            productId: p.id,
            name: p.name,
            photoUrl: photoOf.get(p.id) ?? "",
            size: l.size,
            qty: l.qty,
            pricePesewas: priceOf(p),
            note: l.note,
          };
        }),
      );
      for (const p of rows) {
        if (p.trackStock) await tx.update(products).set({ stock: p.stock - (wanted.get(p.id) ?? 0) }).where(eq(products.id, p.id));
      }
      await tx.insert(orderEvents).values({ orderId: order.id, text: "Order placed on the website, awaiting payment" });
      if (saveAddress) {
        const count = await tx.$count(addresses, eq(addresses.customerId, customerId));
        if (count < 20) await tx.insert(addresses).values({ ...address, customerId, isDefault: count === 0 });
      }
      return { id: order.id, number: order.number, stockChanged: rows.some((p) => p.trackStock) };
    });
    // Stock changed: the shop shows the new counts (and "Sold out").
    if (result.stockChanged) updateTag(CATALOG_TAG);
    after(() => Promise.all([emailCustomerAboutOrder(result.id, { kind: "orderPlaced" }), emailOwnerNewOrder(result.id)]));
    return { ok: true, number: result.number };
  } catch (e) {
    if (e instanceof Problem) return { ok: false, error: e.message, refresh: e.refresh };
    console.error("Placing an order failed", e);
    return { ok: false, error: "Your order couldn't be placed just now. Nothing was charged. Please try again." };
  }
}
