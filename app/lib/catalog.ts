import "server-only";

import { asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "../db";
import { collections, productCollections, productPhotos, products } from "../db/schema";
import type { ShopCatalog, ShopProduct } from "./catalog-types";

// What the shop shows, read from the database: products that are live, and
// their collections. Cached until the admin saves (catalog-actions.ts calls
// updateTag(CATALOG_TAG)), so shoppers don't wait on the database.

export const CATALOG_TAG = "catalog";

export async function getShopCatalog(): Promise<ShopCatalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("max");

  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set, so the shop can't load its products. Add it to .env.local, and to Vercel's environment variables (for builds too).",
    );
  }
  const db = getDb();
  const [productRows, photoRows, collectionRows, linkRows] = await Promise.all([
    db.select().from(products).where(eq(products.status, "live")).orderBy(desc(products.createdAt), asc(products.name)),
    db.select().from(productPhotos).orderBy(asc(productPhotos.position)),
    db.select().from(collections).orderBy(asc(collections.position), asc(collections.createdAt)),
    db.select().from(productCollections).orderBy(asc(productCollections.position)),
  ]);

  const photosOf = Map.groupBy(photoRows, (r) => r.productId);
  const slugOf = new Map(productRows.map((p) => [p.id, p.slug]));
  const collectionSlug = new Map(collectionRows.map((c) => [c.id, c.slug]));
  const cedis = (pesewas: number) => pesewas / 100;

  const shopProducts: ShopProduct[] = productRows.map((p) => {
    const onSale = p.salePricePesewas !== null && p.salePricePesewas < p.pricePesewas;
    return {
      slug: p.slug,
      name: p.name,
      // The shop's `price` is what shoppers pay; `compareAt` is shown crossed out.
      price: cedis(onSale ? p.salePricePesewas! : p.pricePesewas),
      compareAt: onSale ? cedis(p.pricePesewas) : undefined,
      images: (photosOf.get(p.id) ?? []).map((ph) => ph.url),
      alts: (photosOf.get(p.id) ?? []).map((ph) => ph.alt),
      category: p.category,
      gender: p.gender,
      description: p.description,
      fitNote: p.fitNote,
      sizes: p.sizes,
      sizeChart: p.sizeChart,
      care: p.care,
      faqs: p.faqs,
      soldOut: p.trackStock ? p.stock <= 0 : p.soldOut,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      collections: linkRows.filter((l) => l.productId === p.id).map((l) => collectionSlug.get(l.collectionId)!),
    };
  });

  return {
    products: shopProducts,
    collections: collectionRows.map((c) => ({
      slug: c.slug,
      name: c.name,
      description: c.description,
      visible: c.visible,
      onHome: c.onHome,
      // In the collection's own order; only products that are live.
      productSlugs: linkRows
        .filter((l) => l.collectionId === c.id && slugOf.has(l.productId))
        .map((l) => slugOf.get(l.productId)!),
    })),
  };
}

export async function getShopProduct(slug: string) {
  const { products } = await getShopCatalog();
  return products.find((p) => p.slug === slug);
}

/** A collection's live products, in the collection's order. */
export async function getCollectionProducts(slug: string) {
  const { products, collections } = await getShopCatalog();
  const c = collections.find((x) => x.slug === slug);
  if (!c) return [];
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return c.productSlugs.map((s) => bySlug.get(s)!).filter(Boolean);
}
