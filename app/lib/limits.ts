import "server-only";

import { sql } from "drizzle-orm";
import { getDb } from "../db";
import { rateLimit } from "../db/schema";

const HOUR = 60 * 60 * 1000;

/**
 * Counts one more try for `key` and says whether it's within `max` an hour.
 * Kept in the database, so the limit holds across every server.
 */
export async function withinHourlyLimit(key: string, max: number) {
  const now = Date.now();
  const expired = sql`${rateLimit.lastRequest} < ${now - HOUR}`;
  const [row] = await getDb()
    .insert(rateLimit)
    .values({ id: crypto.randomUUID(), key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${now} else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count });
  return row.count <= max;
}
