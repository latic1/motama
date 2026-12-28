import "server-only";

import { and, count, eq, lt, sql } from "drizzle-orm";
import { getDb } from "../db";
import { rateLimit, requestLimitEvent } from "../db/schema";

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

/** True sliding window, using short-lived request records in the database. */
export async function withinSlidingWindowLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"request-limit:" + key}, 0))`);
    await tx.delete(requestLimitEvent).where(and(eq(requestLimitEvent.key, key), lt(requestLimitEvent.createdAt, now - windowMs)));
    await tx.insert(requestLimitEvent).values({ id: crypto.randomUUID(), key, createdAt: now });
    const [{ value }] = await tx.select({ value: count() }).from(requestLimitEvent).where(eq(requestLimitEvent.key, key));
    return value <= max;
  });
}
