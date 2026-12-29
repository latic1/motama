"use server";

import { and, eq, inArray, max, notInArray } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { getDb } from "../../db";
import { collections, productCollections, productPhotos, products } from "../../db/schema";
import { deletePhoto, MAX_PHOTO_BYTES, PHOTO_TYPES, photoUploadLink, type PhotoType } from "../../lib/storage";
import { CATALOG_TAG } from "../../lib/catalog";
import { requireOwner } from "./owner";
import type { AdminProduct, Collection } from "./types";

// Saving products and collections. Every action checks the owner is signed in
// first, and checks what it's given: anyone can call a server action directly.

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });

const pesewas = (cedis: unknown) => {
  const n = Number(cedis);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
};
const text = (v: unknown, maxLength = 5000) => (typeof v === "string" ? v.trim().slice(0, maxLength) : "");
const texts = (v: unknown, maxItems = 50) => (Array.isArray(v) ? v.map((x) => text(x, 500)).filter(Boolean).slice(0, maxItems) : []);
const whole = (v: unknown, fallback = 0) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T) => (options.includes(v as T) ? (v as T) : fallback);
const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);

const isTaken = (e: unknown) => (e as { cause?: { code?: string }; code?: string })?.cause?.code === "23505" || (e as { code?: string })?.code === "23505";

// ---- Products ---------------------------------------------------------------

export async function saveProduct(input: AdminProduct): Promise<ActionResult<{ id: string }>> {
  await requireOwner();
  const db = getDb();

  const name = text(input.name, 200);
  const slug = slugify(text(input.slug, 80) || name);
  const price = pesewas(input.price);
  const salePrice = input.salePrice === null || input.salePrice === undefined ? null : pesewas(input.salePrice);
  const status = oneOf(input.status, ["draft", "live", "archived"] as const, "draft");
  const sizes = texts(input.sizes, 30);
  const photos = (Array.isArray(input.photos) ? input.photos : [])
    .filter((ph) => typeof ph?.src === "string" && (ph.src.startsWith("/") || ph.src.startsWith("https://")))
    .slice(0, 20)
    .map((ph) => ({ url: ph.src.slice(0, 1000), alt: text(ph.alt, 300) }));

  if (!name) return fail("Add a name.");
  if (!slug) return fail("Add a web address for the product.");
  if (!price) return fail("Add a price.");
  if (Number.isNaN(salePrice)) return fail("The sale price isn't a number.");
  if (salePrice !== null && salePrice >= price) return fail("The sale price must be lower than the regular price.");
  if (status === "live" && photos.length === 0) return fail("Add at least one photo before putting it on the shop.");
  if (status === "live" && sizes.length === 0) return fail("Choose at least one size before putting it on the shop.");

  const values = {
    slug,
    name,
    status,
    category: text(input.category, 100),
    gender: oneOf(input.gender, ["women", "men", "unisex"] as const, "women"),
    description: text(input.description),
    fitNote: text(input.fitNote, 500),
    pricePesewas: price,
    salePricePesewas: salePrice,
    sizes,
    sizeChart: oneOf(input.sizeChart, ["women", "men", "none"] as const, "women"),
    trackStock: Boolean(input.trackStock),
    stock: whole(input.stock),
    lowStockAt: whole(input.lowStockAt, 2),
    soldOut: Boolean(input.soldOut),
    care: input.care === null ? null : texts(input.care, 20),
    faqs: (Array.isArray(input.faqs) ? input.faqs : [])
      .map((f) => ({ q: text(f?.q, 300), a: text(f?.a, 2000) }))
      .filter((f) => f.q && f.a)
      .slice(0, 20),
    seoTitle: text(input.seoTitle, 120),
    seoDescription: text(input.seoDescription, 320),
  };
  const collectionIds = (Array.isArray(input.collectionIds) ? input.collectionIds : []).filter(isUuid);
  const existingId = isUuid(input.id) ? input.id : null;

  let removedPhotos: string[] = [];
  try {
    const id = await db.transaction(async (tx) => {
      let id: string;
      if (existingId) {
        const [row] = await tx.update(products).set(values).where(eq(products.id, existingId)).returning({ id: products.id });
        if (!row) throw new Error("not-found");
        id = row.id;
        const before = await tx.select({ url: productPhotos.url }).from(productPhotos).where(eq(productPhotos.productId, id));
        removedPhotos = before.map((r) => r.url).filter((url) => !photos.some((ph) => ph.url === url));
        await tx.delete(productPhotos).where(eq(productPhotos.productId, id));
      } else {
        const [row] = await tx.insert(products).values(values).returning({ id: products.id });
        id = row.id;
      }
      if (photos.length) {
        await tx.insert(productPhotos).values(photos.map((ph, position) => ({ productId: id, url: ph.url, alt: ph.alt, position })));
      }

      // Collections: drop the ones unticked, add newly ticked ones at the end.
      await tx
        .delete(productCollections)
        .where(
          collectionIds.length
            ? and(eq(productCollections.productId, id), notInArray(productCollections.collectionId, collectionIds))
            : eq(productCollections.productId, id),
        );
      if (collectionIds.length) {
        const have = await tx
          .select({ collectionId: productCollections.collectionId })
          .from(productCollections)
          .where(eq(productCollections.productId, id));
        const add = collectionIds.filter((c) => !have.some((h) => h.collectionId === c));
        for (const collectionId of add) {
          const [{ last }] = await tx
            .select({ last: max(productCollections.position) })
            .from(productCollections)
            .where(eq(productCollections.collectionId, collectionId));
          await tx.insert(productCollections).values({ productId: id, collectionId, position: (last ?? -1) + 1 });
        }
      }
      return id;
    });

    // Photos taken out of the product are removed from storage once it's saved.
    await Promise.allSettled(removedPhotos.map(deletePhoto));
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true, id };
  } catch (e) {
    if (isTaken(e)) return fail("Another product already uses this web address. Change the name or the web address.");
    if ((e as Error).message === "not-found") return fail("This product no longer exists.");
    console.error("saveProduct failed", e);
    return fail("Couldn't save this product. Your changes are still here. Retry, and check the app server logs if it keeps happening.");
  }
}

/** A link to upload one product photo straight to storage. */
export async function getPhotoUploadLink(type: string, size: number) {
  await requireOwner();
  if (!(type in PHOTO_TYPES)) return fail("Use a JPG, PNG, WebP or AVIF photo.");
  if (!(size > 0) || size > MAX_PHOTO_BYTES) return fail("Photos must be under 15 MB.");
  try {
    const link = await photoUploadLink("products", type as PhotoType);
    return { ok: true as const, uploadUrl: link.uploadUrl, url: link.publicUrl };
  } catch (e) {
    console.error("getPhotoUploadLink failed", e);
    return fail("Photo storage isn't available just now.");
  }
}

// ---- Collections ------------------------------------------------------------

export async function createCollection(): Promise<ActionResult<{ id: string }>> {
  await requireOwner();
  const db = getDb();
  const [{ last }] = await db.select({ last: max(collections.position) }).from(collections);
  const [row] = await db
    .insert(collections)
    .values({ name: "New collection", slug: `new-collection-${crypto.randomUUID().slice(0, 6)}`, visible: false, position: (last ?? -1) + 1 })
    .returning({ id: collections.id });
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true, id: row.id };
}

export async function saveCollection(input: Collection): Promise<ActionResult> {
  await requireOwner();
  if (!isUuid(input.id)) return fail("This collection no longer exists.");
  const name = text(input.name, 120);
  // A new collection's placeholder address follows its name once it's named.
  const given = text(input.slug, 80);
  const slug = slugify(/^new-collection-[0-9a-f]{6}$/.test(given) ? name : given || name);
  if (!name) return fail("Add a name.");
  if (!slug) return fail("Add a web address for the collection.");
  const productIds = [...new Set((Array.isArray(input.productIds) ? input.productIds : []).filter(isUuid))];

  try {
    await getDb().transaction(async (tx) => {
      const [row] = await tx
        .update(collections)
        .set({ name, slug, description: text(input.description, 2000), visible: Boolean(input.visible), onHome: Boolean(input.onHome) })
        .where(eq(collections.id, input.id))
        .returning({ id: collections.id });
      if (!row) throw new Error("not-found");
      // The list order is the order on the shop.
      await tx.delete(productCollections).where(eq(productCollections.collectionId, input.id));
      if (productIds.length) {
        const real = await tx.select({ id: products.id }).from(products).where(inArray(products.id, productIds));
        const ok = new Set(real.map((r) => r.id));
        const rows = productIds.filter((id) => ok.has(id)).map((productId, position) => ({ productId, collectionId: input.id, position }));
        if (rows.length) await tx.insert(productCollections).values(rows);
      }
    });
    updateTag(CATALOG_TAG);
    refresh();
    return { ok: true };
  } catch (e) {
    if (isTaken(e)) return fail("Another collection already uses this web address.");
    if ((e as Error).message === "not-found") return fail("This collection no longer exists.");
    console.error("saveCollection failed", e);
    return fail("Couldn't save just now. Try again in a moment.");
  }
}

export async function deleteCollection(id: string): Promise<ActionResult> {
  await requireOwner();
  if (!isUuid(id)) return fail("This collection no longer exists.");
  // Its product links go with it; the products themselves stay.
  await getDb().delete(collections).where(eq(collections.id, id));
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true };
}
