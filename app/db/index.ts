import "server-only";

import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// One connection pool per server instance, over Neon's pooled connection
// (DATABASE_URL, the "-pooler" host). Migrations use the direct URL instead:
// see drizzle.config.ts. Values come from .env.local, pulled by `neon env pull`.
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Run `neon env pull` to fetch it into .env.local.");

// Kept on globalThis so dev-server reloads reuse the pool instead of opening new ones.
const globalForDb = globalThis as unknown as { pool?: Pool };
export const pool = globalForDb.pool ?? new Pool({ connectionString: url, max: 5 });
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

// On Vercel (Fluid compute) this closes idle connections before an instance is
// suspended, so they aren't left open. Elsewhere it does nothing.
attachDatabasePool(pool);

export const db = drizzle(pool, { schema });
