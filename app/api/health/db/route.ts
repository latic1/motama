import { sql } from "drizzle-orm";
import { TransactionRollbackError } from "drizzle-orm/errors";
import { connection } from "next/server";
import { getDb } from "../../../db";

/**
 * Checks the site can reach the database: a read, plus a write that is rolled
 * back so nothing is left behind. Answers {"ok":true,"ms":…} or a 503.
 * Shares no connection details or data.
 */
export async function GET() {
  // Always check live, never a copy saved when the site was built.
  await connection();
  const started = Date.now();
  try {
    await getDb().transaction(async (tx) => {
      await tx.execute(sql`create temporary table health_check (n int) on commit drop`);
      await tx.execute(sql`insert into health_check (n) values (1)`);
      const { rows } = await tx.execute<{ n: number }>(sql`select n from health_check`);
      if (rows[0]?.n !== 1) throw new Error("read back the wrong value");
      tx.rollback();
    });
  } catch (error) {
    // Drizzle signals the deliberate rollback with this error; anything else is a failure.
    if (!(error instanceof TransactionRollbackError)) {
      console.error("Database health check failed:", error);
      return Response.json({ ok: false }, { status: 503 });
    }
  }
  return Response.json({ ok: true, ms: Date.now() - started });
}
