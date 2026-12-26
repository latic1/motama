"use server";

import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { after } from "next/server";
import { getDb } from "../../db";
import { addresses, customers, deliveryZones, orderEvents, orderItems, orders, products, productPhotos, user } from "../../db/schema";
import { CATALOG_TAG } from "../../lib/catalog";
import { DELIVERY_TAG } from "../../lib/delivery";
import { emailCustomerAboutOrder, type OrderEmailEvent } from "../../lib/order-emails";
import { REGIONS } from "../../components/account/regions";
import { requireOwner } from "./owner";
import type { DeliveryZone, Order } from "./types";

// Changing orders, customers and delivery zones from the admin. Every action
// checks the owner is signed in, and checks what it's given: anyone can call
// a server action directly.

export type SalesResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });
const text = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const pesewas = (cedis: unknown) => {
  const n = Number(cedis);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
};
const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const BY = "Owner";
const cedisText = (p: number) => `GH₵ ${(p / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

const STAGES = ["new", "confirmed", "packed", "shipped", "delivered"] as const;
const STAGE_TEXT = {
  confirmed: "Order confirmed",
  packed: "Marked as packed",
  shipped: "Marked as shipped",
  delivered: "Marked as delivered",
} as const;

/** Puts sold items back in stock, for products that track it. */
async function restock(tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0], orderId: string) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  let changed = false;
  for (const it of items) {
    if (!it.productId) continue;
    const [p] = await tx
      .update(products)
      .set({ stock: sql`${products.stock} + ${it.qty}` })
      .where(and(eq(products.id, it.productId), eq(products.trackStock, true)))
      .returning({ id: products.id });
    if (p) changed = true;
  }
  return changed;
}

// ---- Orders -----------------------------------------------------------------

export type OrderChange =
  | { kind: "paid"; reference: string }
  | { kind: "advance"; tracking?: string }
  | { kind: "refund"; amount: number; reason: string }
  | { kind: "cancel"; restock: boolean }
  | { kind: "note"; text: string };

export async function updateOrder(id: string, change: OrderChange): Promise<SalesResult> {
  await requireOwner();
  if (!isUuid(id)) return fail("That order couldn't be found.");
  const db = getDb();
  const result = await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, id)).for("update");
    if (!o) return { ...fail("That order couldn't be found."), stockChanged: false };
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
    const total =
      items.reduce((n, it) => n + it.pricePesewas * it.qty, 0) - o.discountPesewas + o.deliveryPesewas + o.dutiesPesewas;
    const paid = o.paymentStatus !== "awaiting" && o.paymentStatus !== "unpaid";
    const event = (t: string, kind: "timeline" | "note" = "timeline") =>
      tx.insert(orderEvents).values({ orderId: id, kind, text: t, by: BY });
    let stockChanged = false;
    /** What to tell the customer, once this is saved. */
    let tell: OrderEmailEvent | null = null;

    switch (change?.kind) {
      case "paid": {
        const reference = text(change.reference, 100);
        if (o.cancelled || paid) return { ...fail("This order doesn't need paying."), stockChanged };
        if (!reference) return { ...fail("Enter the transaction ID."), stockChanged };
        await tx
          .update(orders)
          .set({ paymentStatus: "paid", paymentMethod: o.paymentMethod ?? "momo_manual", paymentReference: reference })
          .where(eq(orders.id, id));
        await event(`Marked as paid by Mobile Money (${reference})`);
        tell = { kind: "paymentConfirmed" };
        break;
      }
      case "advance": {
        if (o.cancelled) return { ...fail("This order was cancelled."), stockChanged };
        if (!paid) return { ...fail("Mark the order as paid first."), stockChanged };
        const next = STAGES[STAGES.indexOf(o.stage) + 1];
        if (!next || next === "new") return { ...fail("This order is already delivered."), stockChanged };
        const tracking = next === "shipped" ? text(change.tracking, 200) : o.tracking;
        await tx.update(orders).set({ stage: next, tracking }).where(eq(orders.id, id));
        await event(next === "shipped" && tracking ? `${STAGE_TEXT[next]} (${tracking})` : STAGE_TEXT[next]);
        if (next === "shipped" || next === "delivered") tell = { kind: next };
        break;
      }
      case "refund": {
        const amount = pesewas(change.amount);
        const refundable = total - o.refundedPesewas;
        if (!paid || o.cancelled) return { ...fail("Only paid orders can be refunded."), stockChanged };
        if (!(amount > 0) || amount > refundable) return { ...fail(`Enter an amount up to ${cedisText(refundable)}.`), stockChanged };
        const refunded = o.refundedPesewas + amount;
        await tx
          .update(orders)
          .set({ refundedPesewas: refunded, paymentStatus: refunded >= total ? "refunded" : "partly_refunded" })
          .where(eq(orders.id, id));
        const reason = text(change.reason, 300);
        await event(`Refunded ${cedisText(amount)}${reason ? `: ${reason}` : ""}`);
        tell = { kind: "refunded", pesewas: amount };
        break;
      }
      case "cancel": {
        if (o.cancelled) return { ...fail("This order is already cancelled."), stockChanged };
        if (o.stage === "delivered") return { ...fail("Delivered orders can't be cancelled."), stockChanged };
        await tx
          .update(orders)
          .set({
            cancelled: true,
            ...(paid ? { refundedPesewas: total, paymentStatus: "refunded" as const } : {}),
          })
          .where(eq(orders.id, id));
        if (change.restock === true) stockChanged = await restock(tx, id);
        await event(
          `Order cancelled${paid ? " and refunded in full" : ""}${change.restock === true ? "; items back in stock" : ""}`,
        );
        tell = { kind: "cancelled", pesewas: paid ? total - o.refundedPesewas : 0 };
        break;
      }
      case "note": {
        const note = text(change.text, 2000);
        if (!note) return { ...fail("Write a note first."), stockChanged };
        await event(note, "note");
        break;
      }
      default:
        return { ...fail("That change isn't possible."), stockChanged };
    }
    await tx.update(orders).set({ updatedAt: new Date() }).where(eq(orders.id, id));
    return { ok: true as const, stockChanged, tell };
  });
  if (result.stockChanged) updateTag(CATALOG_TAG);
  if (!result.ok) return fail(result.error);
  const { tell } = result;
  if (tell) after(() => emailCustomerAboutOrder(id, tell));
  refresh();
  return { ok: true };
}

/** A problem with what was entered; shown to the owner as it is. */
class Problem extends Error {}

/** An order made by hand: a sale on WhatsApp, Instagram, at a market or by phone. */
export type RecordOrderInput = {
  source: Order["source"];
  customerId: string;
  newCustomer: { name: string; whatsapp: string; email: string; country: string };
  lines: { productId: string; size: string; qty: number }[];
  /** A zone's id, or "pickup" for collected in person. */
  zoneId: string;
  delivery: number;
  address: { line1: string; city: string; region: string; gps: string; landmark: string };
  paid: "paid" | "awaiting";
  method: "momo-manual" | "cash";
  reference: string;
};

export async function recordOrder(input: RecordOrderInput): Promise<SalesResult<{ id: string }>> {
  await requireOwner();
  const source = (["whatsapp", "instagram", "market", "phone"] as const).find((s) => s === input?.source);
  if (!source) return fail("Choose where the sale happened.");
  const lines = (Array.isArray(input.lines) ? input.lines : [])
    .filter((l) => isUuid(l?.productId))
    .map((l) => ({ productId: l.productId, size: text(l.size, 30), qty: Math.floor(Number(l.qty)) }));
  if (lines.length === 0 || lines.length > 50 || lines.some((l) => !(l.qty >= 1 && l.qty <= 999))) {
    return fail("Add at least one item, each with a quantity.");
  }
  const delivery = input.zoneId === "pickup" ? 0 : pesewas(input.delivery ?? 0);
  if (Number.isNaN(delivery)) return fail("Enter the delivery charge.");
  const method = input.method === "cash" ? "cash" : "momo_manual";
  const paid = input.paid === "paid";
  const reference = text(input.reference, 100);
  if (paid && method !== "cash" && !reference) return fail("Enter the MoMo transaction ID.");

  const db = getDb();
  try {
    const result = await db.transaction(async (tx) => {
      // Who bought it.
      let customer: typeof customers.$inferSelect | undefined;
      if (isUuid(input.customerId)) {
        [customer] = await tx.select().from(customers).where(eq(customers.id, input.customerId));
        if (!customer) throw new Problem("That customer couldn't be found.");
      } else {
        const name = text(input.newCustomer?.name, 120);
        const phone = text(input.newCustomer?.whatsapp, 40);
        const email = text(input.newCustomer?.email, 200).toLowerCase() || null;
        if (!name || !phone) throw new Problem("Enter the customer's name and WhatsApp number.");
        if (email) {
          const [taken] = await tx.select({ id: customers.id }).from(customers).where(eq(customers.email, email));
          if (taken) throw new Problem("A customer with this email already exists. Choose them from the list instead.");
        }
        [customer] = await tx
          .insert(customers)
          .values({ name, phone, email, country: text(input.newCustomer?.country, 80) || "Ghana" })
          .returning();
      }

      // What they bought, at today's prices.
      const ids = [...new Set(lines.map((l) => l.productId))];
      const rows = await tx.select().from(products).where(inArray(products.id, ids)).for("update");
      const byId = new Map(rows.map((p) => [p.id, p]));
      for (const l of lines) {
        const p = byId.get(l.productId);
        if (!p || p.status === "archived") throw new Problem("One of the products can't be sold any more.");
        if (!l.size) l.size = p.sizes[0] ?? "One size";
        if (p.sizes.length && !p.sizes.includes(l.size)) throw new Problem(`${p.name} doesn't come in size ${l.size}.`);
      }
      const photos = await tx.select().from(productPhotos).where(inArray(productPhotos.productId, ids));
      const photoOf = new Map<string, string>();
      for (const ph of photos.sort((a, b) => a.position - b.position)) if (!photoOf.has(ph.productId)) photoOf.set(ph.productId, ph.url);

      // Where it's going.
      let zoneId: string | null = null;
      if (input.zoneId !== "pickup") {
        if (!isUuid(input.zoneId)) throw new Problem("Choose how it gets to them.");
        const [zone] = await tx.select({ id: deliveryZones.id }).from(deliveryZones).where(eq(deliveryZones.id, input.zoneId));
        if (!zone) throw new Problem("That delivery zone no longer exists.");
        zoneId = zone.id;
      }
      const a = input.address ?? {};
      const address =
        zoneId === null
          ? { name: customer.name, phone: customer.phone, line1: "Collected in person", city: "", region: "", country: customer.country }
          : {
              name: customer.name,
              phone: customer.phone,
              line1: text(a.line1, 200),
              city: text(a.city, 120),
              region: text(a.region, 120),
              country: customer.country,
              gps: text(a.gps, 40),
              landmark: text(a.landmark, 200),
            };

      const [order] = await tx
        .insert(orders)
        .values({
          customerId: customer.id,
          source,
          paymentMethod: method,
          paymentStatus: paid ? "paid" : "awaiting",
          paymentReference: paid ? reference : "",
          deliveryPesewas: delivery,
          deliveryZoneId: zoneId,
          address,
        })
        .returning({ id: orders.id });
      await tx.insert(orderItems).values(
        lines.map((l) => {
          const p = byId.get(l.productId)!;
          return {
            orderId: order.id,
            productId: p.id,
            name: p.name,
            photoUrl: photoOf.get(p.id) ?? "",
            size: l.size,
            qty: l.qty,
            pricePesewas: p.salePricePesewas !== null && p.salePricePesewas < p.pricePesewas ? p.salePricePesewas : p.pricePesewas,
          };
        }),
      );
      // Sold items come out of stock straight away.
      let stockChanged = false;
      for (const p of rows) {
        if (!p.trackStock) continue;
        const qty = lines.filter((l) => l.productId === p.id).reduce((n, l) => n + l.qty, 0);
        await tx.update(products).set({ stock: Math.max(0, p.stock - qty) }).where(eq(products.id, p.id));
        stockChanged = true;
      }
      await tx.insert(orderEvents).values([
        { orderId: order.id, text: `Order recorded by hand (${source})`, by: BY },
        ...(paid ? [{ orderId: order.id, text: `Payment recorded${reference ? ` (${reference})` : ""}`, by: BY }] : []),
      ]);
      return { id: order.id, stockChanged };
    });
    if (result.stockChanged) updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, id: result.id };
  } catch (e) {
    if (e instanceof Problem) return fail(e.message);
    console.error("Recording an order failed", e);
    return fail("The order couldn't be saved. Please try again.");
  }
}

// ---- Customers --------------------------------------------------------------

export async function saveCustomer(id: string, input: { notes: string; tags: string[] }): Promise<SalesResult> {
  await requireOwner();
  if (!isUuid(id)) return fail("That customer couldn't be found.");
  const tags = (Array.isArray(input?.tags) ? input.tags : []).map((t) => text(t, 40)).filter(Boolean).slice(0, 30);
  const [row] = await getDb()
    .update(customers)
    .set({ notes: text(input?.notes, 5000), tags: [...new Set(tags)] })
    .where(eq(customers.id, id))
    .returning({ id: customers.id });
  if (!row) return fail("That customer couldn't be found.");
  refresh();
  return { ok: true };
}

/**
 * Removes a customer's personal details when they ask. Their orders stay (the
 * sales still happened) without their name, phone and street address; their
 * account and saved addresses are deleted.
 */
export async function deleteCustomer(id: string): Promise<SalesResult> {
  await requireOwner();
  if (!isUuid(id)) return fail("That customer couldn't be found.");
  const db = getDb();
  const result = await db.transaction(async (tx) => {
    const [c] = await tx.select().from(customers).where(eq(customers.id, id)).for("update");
    if (!c) return fail("That customer couldn't be found.");
    if (c.userId) {
      const [account] = await tx.select({ role: user.role }).from(user).where(eq(user.id, c.userId));
      if (account?.role === "owner") return fail("This is your own account, so it can't be deleted here.");
    }
    const mine = await tx.select({ id: orders.id, address: orders.address }).from(orders).where(eq(orders.customerId, id));
    for (const o of mine) {
      await tx
        .update(orders)
        .set({
          address: { name: "Deleted customer", phone: "", line1: "", city: o.address.city, region: o.address.region, country: o.address.country },
        })
        .where(eq(orders.id, o.id));
    }
    await tx.delete(addresses).where(eq(addresses.customerId, id));
    await tx
      .update(customers)
      .set({ userId: null, name: "Deleted customer", email: null, phone: "", notes: "", tags: [], promoOptIn: false, promoOptInAt: null })
      .where(eq(customers.id, id));
    // Their sign-in, sessions and password go too.
    if (c.userId) await tx.delete(user).where(eq(user.id, c.userId));
    return { ok: true as const };
  });
  if (result.ok) refresh();
  return result;
}

// ---- Delivery zones ---------------------------------------------------------

export async function saveDeliveryZones(input: DeliveryZone[]): Promise<SalesResult> {
  await requireOwner();
  const list = Array.isArray(input) ? input.slice(0, 50) : [];
  const zones: { id: string | null; values: Omit<typeof deliveryZones.$inferInsert, "position"> }[] = [];
  const regionsUsed = new Set<string>();
  for (const z of list) {
    const name = text(z?.name, 100);
    const abroad = z?.abroad === true;
    const places = [...new Set((Array.isArray(z?.places) ? z.places : []).map((p) => text(p, 80)).filter(Boolean))].slice(0, 300);
    const price = pesewas(z?.price);
    const freeOver = z?.freeOver === null || z?.freeOver === undefined ? null : pesewas(z.freeOver);
    const duties = Number(z?.dutiesPercent ?? 0);
    if (!name) return fail("Every zone needs a name.");
    if (Number.isNaN(price) || (freeOver !== null && Number.isNaN(freeOver))) return fail(`Check the prices for ${name}.`);
    if (!abroad) {
      if (places.some((p) => !REGIONS.includes(p))) return fail(`${name} has a region that isn't in Ghana.`);
      const twice = places.find((p) => regionsUsed.has(p));
      if (twice) return fail(`${twice} is in more than one zone. Each region can only be in one.`);
      places.forEach((p) => regionsUsed.add(p));
    } else if (places.some((p) => p.toLowerCase() === "ghana")) {
      return fail(`${name} lists Ghana: put Ghana's regions in the zones for Ghana instead.`);
    }
    zones.push({
      id: isUuid(z?.id) ? z.id : null,
      values: {
        name,
        abroad,
        places,
        pricePesewas: price,
        freeOverPesewas: freeOver,
        deliveryTime: text(z?.time, 100),
        dutiesPercent: abroad && Number.isFinite(duties) && duties >= 0 && duties <= 100 ? duties : 0,
      },
    });
  }

  await getDb().transaction(async (tx) => {
    const keep = zones.flatMap((z) => (z.id ? [z.id] : []));
    // Orders keep their address and charges; they just lose the link to a deleted zone.
    await tx.delete(deliveryZones).where(keep.length ? notInArray(deliveryZones.id, keep) : undefined);
    for (const [position, z] of zones.entries()) {
      if (z.id) {
        const [row] = await tx.update(deliveryZones).set({ ...z.values, position }).where(eq(deliveryZones.id, z.id)).returning({ id: deliveryZones.id });
        if (row) continue;
      }
      await tx.insert(deliveryZones).values({ ...z.values, position });
    }
  });
  updateTag(DELIVERY_TAG);
  refresh();
  return { ok: true };
}
