"use server";

import { and, eq, ne } from "drizzle-orm";
import { refresh } from "next/cache";
import { getDb } from "../db";
import { addresses, customers, user } from "../db/schema";
import { readAddressInput } from "./address-input";
import { getSignedInCustomer } from "./customer";
import { deliveryCountries } from "./delivery-types";
import { getDeliveryZones } from "./delivery";
import { NAME_ERROR, readName } from "./safe-text";

// A signed-in customer changing their own details and addresses. Each action
// checks who is signed in, and only ever touches that customer's rows.

export type AccountResult = { ok: true } | { ok: false; error: string };

const fail = (error: string): AccountResult => ({ ok: false, error });
const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const SIGNED_OUT = "You've been signed out. Please sign in again.";

export async function updateProfile(input: { name: unknown; phone: unknown }): Promise<AccountResult> {
  const signedIn = await getSignedInCustomer();
  if (!signedIn) return fail(SIGNED_OUT);
  const typed = text(input.name, 200);
  if (!typed) return fail("Please enter your name.");
  const name = readName(typed);
  const phone = text(input.phone, 40);
  if (!name) return fail(NAME_ERROR);
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx.update(customers).set({ name, phone }).where(eq(customers.id, signedIn.customer.id));
    await tx.update(user).set({ name }).where(eq(user.id, signedIn.user.id));
  });
  refresh();
  return { ok: true };
}

/** Adds an address, or changes one (when `id` is given). */
export async function saveAddress(input: { id?: unknown; address: unknown; isDefault: unknown }): Promise<AccountResult> {
  const signedIn = await getSignedInCustomer();
  if (!signedIn) return fail(SIGNED_OUT);
  const address = readAddressInput(input.address, deliveryCountries(await getDeliveryZones()));
  if (typeof address === "string") return fail(address);
  const customerId = signedIn.customer.id;
  const id = typeof input.id === "string" ? input.id : null;
  const db = getDb();
  const result = await db.transaction(async (tx) => {
    const existing = await tx.select({ id: addresses.id }).from(addresses).where(eq(addresses.customerId, customerId));
    if (id && !existing.some((a) => a.id === id)) return fail("That address couldn't be found.");
    if (!id && existing.length >= 20) return fail("You can save up to 20 addresses.");
    const isDefault = input.isDefault === true || existing.length === 0 || (existing.length === 1 && id !== null);
    const [row] = id
      ? await tx.update(addresses).set({ ...address, isDefault }).where(eq(addresses.id, id)).returning()
      : await tx.insert(addresses).values({ ...address, customerId, isDefault }).returning();
    if (isDefault) {
      await tx
        .update(addresses)
        .set({ isDefault: false })
        .where(and(eq(addresses.customerId, customerId), ne(addresses.id, row.id)));
    }
    return { ok: true } as const;
  });
  if (result.ok) refresh();
  return result;
}

export async function deleteAddress(id: unknown): Promise<AccountResult> {
  const signedIn = await getSignedInCustomer();
  if (!signedIn) return fail(SIGNED_OUT);
  if (!isUuid(id)) return fail("That address couldn't be found.");
  const customerId = signedIn.customer.id;
  await getDb().transaction(async (tx) => {
    const [gone] = await tx
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.customerId, customerId)))
      .returning();
    // The default was deleted: the oldest one left takes over.
    if (gone?.isDefault) {
      const [next] = await tx.select().from(addresses).where(eq(addresses.customerId, customerId)).orderBy(addresses.createdAt).limit(1);
      if (next) await tx.update(addresses).set({ isDefault: true }).where(eq(addresses.id, next.id));
    }
  });
  refresh();
  return { ok: true };
}

export async function setDefaultAddress(id: unknown): Promise<AccountResult> {
  const signedIn = await getSignedInCustomer();
  if (!signedIn) return fail(SIGNED_OUT);
  if (!isUuid(id)) return fail("That address couldn't be found.");
  const customerId = signedIn.customer.id;
  const result = await getDb().transaction(async (tx) => {
    const [mine] = await tx.select({ id: addresses.id }).from(addresses).where(and(eq(addresses.id, id), eq(addresses.customerId, customerId)));
    if (!mine) return fail("That address couldn't be found.");
    await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.customerId, customerId));
    await tx.update(addresses).set({ isDefault: true }).where(eq(addresses.id, id));
    return { ok: true } as const;
  });
  if (result.ok) refresh();
  return result;
}
