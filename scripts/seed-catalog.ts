// Copies the shop's current sample catalogue (app/data/products.ts) into the
// database, so the admin starts with the same products the shop shows.
//
//   npm run db:seed-catalog
//
// Safe to run again: products and collections that already exist (same web
// address) are left exactly as they are, so edits made in the admin are kept.
// Photos keep pointing at the files in /public/images; new photos added in the
// admin go to photo storage (R2).
//
// It also adds example delivery zones if there are none yet, so checkout can
// work; change them in the admin under Settings > Delivery.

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
import { REGIONS } from "../app/components/account/regions";

loadEnvConfig(process.cwd(), false, { info() {}, error: console.error });
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. Run `neon env pull` first.");

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
const db = drizzle(pool, { schema, casing: "snake_case" });
const { products, productPhotos, collections, productCollections, deliveryZones } = schema;

// EXAMPLE delivery zones, so checkout works before the owner sets real ones in
// the admin (Settings > Delivery). Only added when there are no zones at all.
const near = ["Northern", "Savannah", "North East"];
const exampleZones = [
  { name: "Tamale and Northern", abroad: false, places: near, price: 30, freeOver: 1500, time: "1–2 days", duties: 0 },
  { name: "Accra and Tema", abroad: false, places: ["Greater Accra"], price: 60, freeOver: 1500, time: "2–3 days", duties: 0 },
  {
    name: "Other regions",
    abroad: false,
    places: REGIONS.filter((r) => ![...near, "Greater Accra"].includes(r)),
    price: 70,
    freeOver: null,
    time: "2–4 days, collect at the bus station",
    duties: 0,
  },
  { name: "United Kingdom", abroad: true, places: ["United Kingdom"], price: 450, freeOver: null, time: "5–8 working days", duties: 20 },
  { name: "Europe", abroad: true, places: ["Germany", "France", "Netherlands", "Italy", "Spain"], price: 520, freeOver: null, time: "6–10 working days", duties: 22 },
  { name: "Rest of the world", abroad: true, places: ["United States", "Canada"], price: 600, freeOver: null, time: "7–12 working days", duties: 18 },
];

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

  if ((await db.$count(deliveryZones)) === 0) {
    await db.insert(deliveryZones).values(
      exampleZones.map((z, position) => ({
        name: z.name,
        abroad: z.abroad,
        places: z.places,
        pricePesewas: z.price * 100,
        freeOverPesewas: z.freeOver === null ? null : z.freeOver * 100,
        deliveryTime: z.time,
        dutiesPercent: z.duties,
        position,
      })),
    );
    console.log(`Example delivery zones added: ${exampleZones.length}. Change them in the admin, under Settings > Delivery.`);
  } else {
    console.log("Delivery zones already set up: left as they are.");
  }

  const total = ours(allProducts).length;
  console.log(`Products added: ${added} of ${total}${added < total ? " (the rest were already there)" : ""}.`);
}

main()
  .catch((e) => {
    console.error("Nothing was changed:", e.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
