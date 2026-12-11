// Copies the shop's current sample catalogue (app/data/products.ts) into the
// database, so the admin starts with the same products the shop shows.
//
//   npm run db:seed-catalog
//
// Safe to run again: products and collections that already exist (same web
// address) are left exactly as they are, so edits made in the admin are kept.
// Photos keep pointing at the files in /public/images; new photos added in the
// admin go to photo storage (R2).

import { loadEnvConfig } from "@next/env";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import {
  allProducts,
  chartFor,
  getDetails,
  menProducts,
  productPhotos as photosFor,
  sizesFor,
  womenProducts,
} from "../app/data/products";
import * as schema from "../app/db/schema";

loadEnvConfig(process.cwd(), false, { info() {}, error: console.error });
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. Run `neon env pull` first.");

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
const db = drizzle(pool, { schema, casing: "snake_case" });
const { products, productPhotos, collections, productCollections } = schema;

// Kilentar items are another brand's demo products, not Mottama's.
const ours = <T extends { slug: string }>(list: T[]) => list.filter((p) => !p.slug.startsWith("kilentar-"));
const menSlugs = new Set(menProducts.map((p) => p.slug));
const toPesewas = (cedis: number) => Math.round(cedis * 100);

async function main() {
  let added = 0;
  const idOf = new Map<string, string>();

  await db.transaction(async (tx) => {
    for (const p of ours(allProducts)) {
      const d = getDetails(p.slug);
      const men = menSlugs.has(p.slug);
      const [row] = await tx
        .insert(products)
        .values({
          slug: p.slug,
          name: p.name,
          status: "live",
          category: d?.category ?? (men ? "Men's tops" : "Women's tops"),
          gender: men ? "men" : "women",
          description: d?.description ?? "",
          fitNote: d?.fitNote ?? "",
          // A product on sale keeps its regular price and gets a sale price.
          pricePesewas: toPesewas(p.compareAt ?? p.price),
          salePricePesewas: p.compareAt ? toPesewas(p.price) : null,
          sizes: sizesFor(p.slug),
          sizeChart: chartFor(p.slug),
          care: d?.care ?? null,
          faqs: d?.faqs ?? [],
        })
        .onConflictDoNothing({ target: products.slug })
        .returning({ id: products.id });
      if (!row) continue; // already in the database: leave it alone
      added++;
      idOf.set(p.slug, row.id);
      const photos = photosFor(p.slug);
      if (photos.length) {
        await tx.insert(productPhotos).values(photos.map((url, position) => ({ productId: row.id, url, alt: p.name, position })));
      }
    }

    const lists = [
      { slug: "women", name: "Women", description: "Dresses, tops and trousers cut from handwoven cloth.", items: ours(womenProducts) },
      { slug: "men", name: "Men", description: "Shirts, smocks and jackets in strip-woven cotton.", items: ours(menProducts) },
    ];
    for (const [position, c] of lists.entries()) {
      const [row] = await tx
        .insert(collections)
        .values({ slug: c.slug, name: c.name, description: c.description, visible: true, onHome: true, position })
        .onConflictDoNothing({ target: collections.slug })
        .returning({ id: collections.id });
      if (!row) continue;
      const links = c.items
        .map((p, i) => ({ productId: idOf.get(p.slug), collectionId: row.id, position: i }))
        .filter((l): l is { productId: string; collectionId: string; position: number } => Boolean(l.productId));
      if (links.length) await tx.insert(productCollections).values(links).onConflictDoNothing();
      console.log(`Collection "${c.name}": ${links.length} products`);
    }
  });

  const total = ours(allProducts).length;
  console.log(`Products added: ${added} of ${total}${added < total ? " (the rest were already there)" : ""}.`);
}

main()
  .catch((e) => {
    console.error("Nothing was changed:", e.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
