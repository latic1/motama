import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "../db";
import { addresses, customers, orderItems, orders, products } from "../db/schema";
import type { CustomerOrder, OrderStatus, SavedAddress } from "./account-types";
import { getAuth } from "./auth";

// The signed-in shopper and their customer record. A customer record is made
// the first time someone with an account uses the shop's account pages or
// checkout. It's never matched to an older record by email: emails aren't
// verified yet, so anyone could otherwise sign up as someone else and see
// their orders.

export const getSignedInCustomer = cache(async () => {
  // Read the request first, so pages that use this are never prerendered.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { user } = session;
  const db = getDb();
  let [customer] = await db.select().from(customers).where(eq(customers.userId, user.id));
  if (!customer) {
    const email = user.email.toLowerCase();
    const [taken] = await db.select({ id: customers.id }).from(customers).where(eq(customers.email, email));
    [customer] = await db
      .insert(customers)
      .values({ userId: user.id, name: user.name, email: taken ? null : email })
      .onConflictDoNothing({ target: customers.userId })
      .returning();
    // Made at the same moment by another request.
    customer ??= (await db.select().from(customers).where(eq(customers.userId, user.id)))[0];
  }
  return { user, customer };
});

/** The signed-in customer, or a trip to sign-in that comes back to `next`. */
export async function requireCustomer(next: string) {
  const signedIn = await getSignedInCustomer();
  if (!signedIn) redirect(`/account/sign-in?next=${encodeURIComponent(next)}`);
  return signedIn;
}

export async function loadAddresses(customerId: string): Promise<SavedAddress[]> {
  const rows = await getDb()
    .select()
    .from(addresses)
    .where(eq(addresses.customerId, customerId))
    .orderBy(desc(addresses.isDefault), asc(addresses.createdAt));
  return rows.map((a) => ({
    id: a.id,
    fullName: a.fullName,
    phone: a.phone,
    line1: a.line1,
    line2: a.line2,
    city: a.city,
    region: a.region,
    country: a.country,
    isDefault: a.isDefault,
  }));
}

export function orderStatus(o: { cancelled: boolean; paymentStatus: string; stage: string }): OrderStatus {
  if (o.cancelled) return "Cancelled";
  if (o.stage === "delivered") return "Delivered";
  if (o.stage === "shipped") return "Shipped";
  if (o.paymentStatus === "awaiting" || o.paymentStatus === "unpaid") return "Awaiting payment";
  return "Processing";
}

/** A customer's orders, newest first; or just one, by its number. */
export async function loadOrders(customerId: string, number?: number): Promise<CustomerOrder[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(orders)
    .where(number === undefined ? eq(orders.customerId, customerId) : and(eq(orders.customerId, customerId), eq(orders.number, number)))
    .orderBy(desc(orders.createdAt));
  if (rows.length === 0) return [];
  const items = await db
    .select({ item: orderItems, slug: products.slug })
    .from(orderItems)
    .leftJoin(products, eq(products.id, orderItems.productId))
    .where(inArray(orderItems.orderId, rows.map((o) => o.id)));
  const itemsOf = Map.groupBy(items, (r) => r.item.orderId);
  const cedis = (p: number) => p / 100;
  return rows.map((o) => ({
    id: o.id,
    number: o.number,
    createdAt: o.createdAt.toISOString(),
    status: orderStatus(o),
    items: (itemsOf.get(o.id) ?? []).map(({ item, slug }) => ({
      slug: slug ?? "",
      name: item.name,
      photo: item.photoUrl,
      size: item.size,
      qty: item.qty,
      price: cedis(item.pricePesewas),
      note: item.note,
    })),
    discount: cedis(o.discountPesewas),
    delivery: cedis(o.deliveryPesewas),
    duties: cedis(o.dutiesPesewas),
    address: [o.address.name, o.address.line1, o.address.line2, o.address.city, o.address.region, o.address.country, o.address.phone]
      .filter(Boolean)
      .join(", "),
    tracking: o.tracking,
  }));
}
