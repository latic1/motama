import { createHash } from "node:crypto";
import { and, eq, gt, ne, sql } from "drizzle-orm";
import { generateRandomString, hashPassword } from "better-auth/crypto";
import { NextResponse } from "next/server";
import { ipAddress } from "@vercel/functions";
import { getDb } from "../../../../db";
import { account, adminInvitation, adminInvitationDelivery, user } from "../../../../db/schema";
import { withinSlidingWindowLimit } from "../../../../lib/limits";
import { AUTH_PASSWORD_MAX_LENGTH } from "../../../../lib/password-limits";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

type InviteAcceptanceBody = { token: string; name: string; password: string };

function isInviteAcceptanceBody(body: unknown): body is InviteAcceptanceBody {
  return (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body) &&
    "token" in body &&
    typeof body.token === "string" &&
    body.token.length > 0 &&
    body.token.length <= 200 &&
    "name" in body &&
    typeof body.name === "string" &&
    "password" in body &&
    typeof body.password === "string"
  );
}

export async function POST(request: Request) {
  try {
    const max = Math.max(1, Number(process.env.ADMIN_INVITE_ACCEPT_MAX || 10));
    const windowMs = Math.max(60_000, Number(process.env.ADMIN_INVITE_ACCEPT_WINDOW_MS || 10 * 60 * 1000));
    const clientIp = ipAddress(request) ?? "local";
    if (!(await withinSlidingWindowLimit(`admin-invite-accept:${clientIp}`, max, windowMs))) {
      return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
    }

    let parsed: unknown;
    try {
      parsed = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }
    if (!isInviteAcceptanceBody(parsed)) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    const { token, password } = parsed;
    const name = parsed.name.trim().slice(0, 100);
    if (!name) return NextResponse.json({ error: "Enter a name." }, { status: 400 });
    if (password.length < 12) return NextResponse.json({ error: "Use a password of at least 12 characters." }, { status: 400 });
    if (password.length > AUTH_PASSWORD_MAX_LENGTH) {
      return NextResponse.json({ error: `Use a password of no more than ${AUTH_PASSWORD_MAX_LENGTH} characters.` }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const db = getDb();
    const accepted = await db.transaction(async (tx) => {
      const initial = await tx
        .select()
        .from(adminInvitation)
        .where(and(eq(adminInvitation.tokenHash, hashToken(token)), eq(adminInvitation.status, "pending"), gt(adminInvitation.expiresAt, new Date())))
        .limit(1);
      if (!initial[0]) return { ok: false as const, error: "This invitation is invalid or has expired.", status: 400 };

      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"admin-invite:" + initial[0].email}, 0))`);
      const current = await tx
        .select()
        .from(adminInvitation)
        .where(and(eq(adminInvitation.tokenHash, hashToken(token)), eq(adminInvitation.status, "pending"), gt(adminInvitation.expiresAt, new Date())))
        .limit(1)
        .for("update");
      const invite = current[0];
      if (!invite) return { ok: false as const, error: "This invitation is invalid or has expired.", status: 400 };

      const existing = await tx.select({ id: user.id }).from(user).where(eq(user.email, invite.email)).limit(1);
      if (existing.length) return { ok: false as const, error: "An account already exists for this email.", status: 409 };

      const userId = generateRandomString(32);
      await tx.insert(user).values({ id: userId, name, email: invite.email, emailVerified: true, role: invite.role });
      await tx.insert(account).values({
        id: generateRandomString(32),
        userId,
        accountId: userId,
        providerId: "credential",
        password: passwordHash,
      });
      const [claimed] = await tx
        .update(adminInvitation)
        .set({ status: "accepted", acceptedAt: new Date() })
        .where(and(eq(adminInvitation.id, invite.id), eq(adminInvitation.status, "pending"), gt(adminInvitation.expiresAt, new Date())))
        .returning({ id: adminInvitation.id });
      if (!claimed) throw new Error("Invitation changed during acceptance.");
      await tx
        .update(adminInvitation)
        .set({ status: "revoked" })
        .where(and(eq(adminInvitation.email, invite.email), eq(adminInvitation.status, "pending"), ne(adminInvitation.id, invite.id)));
      await tx
        .update(adminInvitationDelivery)
        .set({ claimedUntil: null, lastError: "Invitation is no longer active." })
        .where(eq(adminInvitationDelivery.invitationId, invite.id));
      return { ok: true as const };
    });
    if (!accepted.ok) return NextResponse.json({ error: accepted.error }, { status: accepted.status });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin invitation acceptance failed", error);
    return NextResponse.json({ error: "The invitation could not be accepted." }, { status: 500 });
  }
}
