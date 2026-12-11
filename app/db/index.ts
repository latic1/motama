import "server-only";

import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// One connection pool per server instance, over Neon's pooled connection
// (DATABASE_URL, the "-pooler" host). Migrations use the direct URL instead:
// see drizzle.config.ts. Locally the value comes from .env.local (pulled by
// `neon env pull`); on Vercel, from the project's environment variables.
//
// The pool is only created on first use, not when this file is loaded, so
// `next build` works without database settings: the build loads every route
// but never needs to talk to the database.

type Db = NodePgDatabase<typeof schema>;

// Kept on globalThis so dev-server reloads reuse the pool instead of opening new ones.
const globalForDb = globalThis as unknown as { db?: Db };

export function getDb(): Db {
  if (globalForDb.db) return globalForDb.db;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Locally, run `neon env pull`; on Vercel, add it to the project's environment variables.",
    );
  }
  const pool = new Pool({ connectionString: url, max: 5 });
  // On Vercel (Fluid compute) this closes idle connections before an instance
  // is suspended, so they aren't left open. Elsewhere it does nothing.
  attachDatabasePool(pool);
  globalForDb.db = drizzle(pool, { schema, casing: "snake_case" });
  return globalForDb.db;
}
