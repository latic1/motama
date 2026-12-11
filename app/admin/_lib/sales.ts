import "server-only";

import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "../../db";
import { customers, deliveryZones, orderEvents, orderItems, orders, user } from "../../db/schema";
import type { Customer, DeliveryZone, Order } from "./types";

/** Orders, customers and delivery zones from the database, in the shapes the admin screens use. */
export type Sales = { orders: Order[]; customers: Customer[]; zones: DeliveryZone[] };

const cedis = (pesewas: number) => pesewas / 100;
const METHOD = { momo: "momo", card: "card", momo_manual: "momo-manual", cash: "cash" } as const;
const STATUS = {
  awaiting: "awaiting",
  paid: "paid",
  partly_refunded: "partly-refunded",
  refunded: "refunded",
  unpaid: "unpaid",
} as const;

export async function loadSales(): Promise<Sales> {
  const db = getDb();
  const [orderRows, itemRows, eventRows, customerRows, zoneRows] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)),
    db.select().from(orderItems),
    db.select().from(orderEvents).orderBy(asc(orderEvents.createdAt)),
    db
      .select({ c: customers, accountEmail: user.email })
      .from(customers)
      .leftJoin(user, eq(user.id, customers.userId))
      .orderBy(asc(customers.name)),
    db.select().from(deliveryZones).orderBy(asc(deliveryZones.position)),
  ]);
  const itemsOf = Map.groupBy(itemRows, (r) => r.orderId);
  const eventsOf = Map.groupBy(eventRows, (r) => r.orderId);

  return {
    orders: orderRows.map((o) => {
      const events = eventsOf.get(o.id) ?? [];
      const entry = (e: (typeof events)[number]) => ({ at: e.createdAt.toISOString(), text: e.text, by: e.by || undefined });
      return {
        id: o.id,
        number: o.number,
        createdAt: o.createdAt.toISOString(),
        source: o.source,
        customerId: o.customerId,
        items: (itemsOf.get(o.id) ?? []).map((it) => ({
          productId: it.productId ?? "",
          name: it.name,
          photo: it.photoUrl,
          size: it.size,
          qty: it.qty,
          price: cedis(it.pricePesewas),
          note: it.note || undefined,
        })),
        discount: cedis(o.discountPesewas),
        delivery: cedis(o.deliveryPesewas),
        duties: cedis(o.dutiesPesewas),
        shownCurrency: o.shownCurrency,
        shownRate: o.shownRate,
        payment: {
          method: o.paymentMethod ? METHOD[o.paymentMethod] : null,
          status: STATUS[o.paymentStatus],
          reference: o.paymentReference,
          refunded: cedis(o.refundedPesewas),
        },
        stage: o.stage,
        cancelled: o.cancelled,
        zoneId: o.deliveryZoneId ?? "",
        address: {
          name: o.address.name,
          phone: o.address.phone,
          line1: [o.address.line1, o.address.line2].filter(Boolean).join(", "),
          city: o.address.city,
          region: o.address.region,
          country: o.address.country,
          gps: o.address.gps ?? "",
          landmark: o.address.landmark ?? "",
        },
        tracking: o.tracking,
        notes: events.filter((e) => e.kind === "note").map(entry),
        timeline: events.filter((e) => e.kind === "timeline").map(entry),
      };
    }),
    customers: customerRows.map(({ c, accountEmail }) => ({
      id: c.id,
      name: c.name,
      whatsapp: c.phone,
      email: c.email ?? accountEmail ?? "",
      country: c.country,
      joinedAt: c.createdAt.toISOString(),
      promoOptIn: { on: c.promoOptIn, at: c.promoOptInAt?.toISOString() ?? null },
      tags: c.tags,
      notes: c.notes,
      currency: c.currency,
    })),
    zones: zoneRows.map((z) => ({
      id: z.id,
      name: z.name,
      abroad: z.abroad,
      places: z.places,
      price: cedis(z.pricePesewas),
      freeOver: z.freeOverPesewas === null ? null : cedis(z.freeOverPesewas),
      time: z.deliveryTime,
      dutiesPercent: z.dutiesPercent,
    })),
  };
}
