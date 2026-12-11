import "server-only";

import { asc } from "drizzle-orm";
import { getDb } from "../../db";
import { collections, productCollections, productPhotos, products } from "../../db/schema";
import type { AdminProduct, Collection } from "./types";

/** Products and collections from the database, in the shapes the admin screens use. */
export type Catalog = { products: AdminProduct[]; collections: Collection[] };

const cedis = (pesewas: number) => pesewas / 100;

export async function loadCatalog(): Promise<Catalog> {
  const db = getDb();
  const [productRows, photoRows, collectionRows, linkRows] = await Promise.all([
    db.select().from(products).orderBy(asc(products.createdAt), asc(products.name)),
    db.select().from(productPhotos).orderBy(asc(productPhotos.position)),
    db.select().from(collections).orderBy(asc(collections.position), asc(collections.createdAt)),
    db.select().from(productCollections).orderBy(asc(productCollections.position)),
  ]);

  const photosOf = Map.groupBy(photoRows, (r) => r.productId);
  const linksOfProduct = Map.groupBy(linkRows, (r) => r.productId);
  const linksOfCollection = Map.groupBy(linkRows, (r) => r.collectionId);

  return {
    // Newest first, as the admin list shows them.
    products: productRows.reverse().map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      status: p.status,
      category: p.category,
      gender: p.gender,
      description: p.description,
      fitNote: p.fitNote,
      photos: (photosOf.get(p.id) ?? []).map((ph) => ({ src: ph.url, alt: ph.alt })),
      price: cedis(p.pricePesewas),
      salePrice: p.salePricePesewas === null ? null : cedis(p.salePricePesewas),
      sizes: p.sizes,
      sizeChart: p.sizeChart,
      trackStock: p.trackStock,
      stock: p.stock,
      lowStockAt: p.lowStockAt,
      soldOut: p.soldOut,
      collectionIds: (linksOfProduct.get(p.id) ?? []).map((l) => l.collectionId),
      care: p.care,
      faqs: p.faqs,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      updatedAt: p.updatedAt.toISOString(),
    })),
    collections: collectionRows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      visible: c.visible,
      onHome: c.onHome,
      productIds: (linksOfCollection.get(c.id) ?? []).map((l) => l.productId),
    })),
  };
}
