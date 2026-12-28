import assert from "node:assert/strict";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { Pool } from "pg";
import { test } from "node:test";

const connectionString = process.env.INVITATION_TEST_DATABASE_URL;

test(
  "a revoked invitation cannot create an account when acceptance resumes after validation",
  { skip: connectionString ? false : "Set INVITATION_TEST_DATABASE_URL to an isolated migrated database." },
  async () => {
    if (!connectionString) return;
    process.env.DATABASE_URL = connectionString;
    process.env.ADMIN_INVITE_ACCEPT_MAX = "1000";
    const ip = `invitation-race-${randomUUID()}`;
    const email = `invitation-race-${randomUUID()}@example.test`;
    const inviterId = randomUUID();
    const invitationId = randomUUID().replace(/-/g, "");
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const pool = new Pool({ connectionString, max: 5 });
    const blocker = await pool.connect();
    let blockerOpen = false;
    let accepting: Promise<Response> | undefined;

    try {
      await pool.query(
        `insert into "user" (id, name, email, email_verified, role) values ($1, 'Race test owner', $2, true, 'owner')`,
        [inviterId, `${inviterId}@example.test`],
      );
      await pool.query(
        `insert into admin_invitation (id, name, email, role, revision, token_hash, invited_by, expires_at)
         values ($1, 'Race test invitee', $2, 'staff', 1, $3, $4, now() + interval '1 day')`,
        [invitationId, email, tokenHash, inviterId],
      );

      await blocker.query("begin");
      blockerOpen = true;
      await blocker.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [`admin-invite:${email}`]);

      const { POST } = await import("./route");
      accepting = POST(
        new Request("http://localhost/api/admin/invite/accept", {
          method: "POST",
          headers: { "content-type": "application/json", "x-real-ip": ip },
          body: JSON.stringify({ token, name: "Race Test", password: "race-test-password-123" }),
        }),
      );
      const deadline = Date.now() + 10_000;
      let isWaitingForLock = false;
      while (!isWaitingForLock && Date.now() < deadline) {
        const result = await pool.query(
          `select exists (
             select 1 from pg_stat_activity
             where datname = current_database()
               and pid <> pg_backend_pid()
               and wait_event_type = 'Lock'
               and wait_event = 'advisory'
           ) as waiting`,
        );
        isWaitingForLock = result.rows[0].waiting;
        if (!isWaitingForLock) await delay(50);
      }
      assert.equal(isWaitingForLock, true, "acceptance should pause on the invitation lock after reading the valid token");

      await blocker.query(`update admin_invitation set status = 'revoked' where id = $1`, [invitationId]);
      await blocker.query("commit");
      blockerOpen = false;

      const response = await accepting;
      assert.equal(response.status, 400);
      const { rows } = await pool.query(`select id from "user" where email = $1`, [email]);
      assert.equal(rows.length, 0, "the revoked invitation must not create an account");
    } finally {
      if (blockerOpen) await blocker.query("rollback");
      if (accepting) await accepting;
      await pool.query(`delete from admin_invitation where id = $1`, [invitationId]);
      await pool.query(`delete from "user" where id = $1 or email = $2`, [inviterId, email]);
      await pool.query(`delete from request_limit_event where key = $1`, [`admin-invite-accept:${ip}`]);
      blocker.release();
      await pool.end();
    }
  },
);
