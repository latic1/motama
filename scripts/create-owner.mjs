// Creates the owner's admin account, or resets its password if it exists.
//
//   npm run admin:create-owner
//
// Asks for name, email and password here in the terminal; the password is
// stored only as a hash. Uses DATABASE_URL from .env.local (or the environment).

import nextEnv from "@next/env";
import { createInterface } from "node:readline/promises";
import { generateRandomString, hashPassword } from "better-auth/crypto";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error: console.error });

async function ask(question, { hidden = false } = {}) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) {
    // Print the question, then echo nothing while the password is typed.
    rl._writeToOutput = (s) => {
      if (s.startsWith(question)) rl.output.write(question);
    };
  }
  const answer = await rl.question(question);
  rl.close();
  if (hidden) process.stdout.write("\n");
  return answer.trim();
}

// OWNER_NAME / OWNER_EMAIL / OWNER_PASSWORD can be given instead of typing them.
const name = process.env.OWNER_NAME || (await ask("Your name: "));
const email = (process.env.OWNER_EMAIL || (await ask("Email to sign in with: "))).toLowerCase();
let password = process.env.OWNER_PASSWORD;
if (!password) {
  password = await ask("Password (at least 12 characters, not shown): ", { hidden: true });
  const again = await ask("Same password again: ", { hidden: true });
  if (again !== password) fail("The two passwords don't match. Nothing was changed.");
}

if (!name) fail("A name is needed.");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("That doesn't look like an email address.");
if (password.length < 12) fail("The password needs at least 12 characters.");
if (!process.env.DATABASE_URL) fail("DATABASE_URL is not set. Run `neon env pull` first.");

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("begin");
  const hash = await hashPassword(password);
  const found = await client.query(`select id from "user" where email = $1`, [email]);
  let userId = found.rows[0]?.id;
  if (userId) {
    await client.query(`update "user" set name = $2, role = 'owner', updated_at = now() where id = $1`, [userId, name]);
  } else {
    userId = generateRandomString(32);
    await client.query(
      `insert into "user" (id, name, email, email_verified, role) values ($1, $2, $3, true, 'owner')`,
      [userId, name, email],
    );
  }
  const updated = await client.query(
    `update account set password = $2, updated_at = now() where user_id = $1 and provider_id = 'credential'`,
    [userId, hash],
  );
  if (updated.rowCount === 0) {
    await client.query(
      `insert into account (id, user_id, account_id, provider_id, password) values ($1, $2, $2, 'credential', $3)`,
      [generateRandomString(32), userId, hash],
    );
  }
  // Signs out anywhere the old password was in use.
  await client.query(`delete from session where user_id = $1`, [userId]);
  await client.query("commit");
  console.log(found.rows[0] ? `Updated the owner account for ${email}.` : `Created the owner account for ${email}.`);
  console.log("Sign in at /admin/sign-in.");
} catch (e) {
  await client.query("rollback");
  fail(`Nothing was changed: ${e.message}`);
} finally {
  await client.end();
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
