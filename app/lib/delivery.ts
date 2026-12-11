import "server-only";

import { asc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "../db";
import { deliveryZones } from "../db/schema";
import type { ShopZone } from "./delivery-types";

// The admin's delivery zones. Cached until the admin saves them
// (delivery-actions.ts calls updateTag(DELIVERY_TAG)).

export const DELIVERY_TAG = "delivery";

export async function getDeliveryZones(): Promise<ShopZone[]> {
  "use cache";
  cacheTag(DELIVERY_TAG);
  cacheLife("max");
  const rows = await getDb().select().from(deliveryZones).orderBy(asc(deliveryZones.position));
  return rows.map((z) => ({
    id: z.id,
    name: z.name,
    abroad: z.abroad,
    places: z.places,
    pricePesewas: z.pricePesewas,
    freeOverPesewas: z.freeOverPesewas,
    time: z.deliveryTime,
    dutiesPercent: z.dutiesPercent,
  }));
}
