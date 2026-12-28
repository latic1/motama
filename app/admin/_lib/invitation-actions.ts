"use server";

import { randomBytes, createHash } from "node:crypto";
import { and, desc, eq, lt, max, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { generateRandomString } from "better-auth/crypto";
import { getDb } from "../../db";
import { adminInvitation, adminInvitationDelivery, user } from "../../db/schema";
import { sendAdminInviteEmail, type DeliveryResult } from "../../lib/auth-emails";
import { requireOwner } from "./owner";

export type InvitationResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

async function deliverInvitation(invitationId: string) {
  const db = getDb();
  const token = randomBytes(32).toString("base64url");
  const claim = await db.transaction(async (tx) => {
    const [initial] = await tx
      .select({ email: adminInvitation.email })
      .from(adminInvitation)
      .where(eq(adminInvitation.id, invitationId))
      .limit(1);
    if (!initial) return null;
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"admin-invite:" + initial.email}, 0))`);
    const [current] = await tx
      .select({
        id: adminInvitation.id,
        name: adminInvitation.name,
        email: adminInvitation.email,
        role: adminInvitation.role,
        status: adminInvitation.status,
        expiresAt: adminInvitation.expiresAt,
        tokenHash: adminInvitation.tokenHash,
        deliveredAt: adminInvitationDelivery.deliveredAt,
        claimedUntil: adminInvitationDelivery.claimedUntil,
      })
      .from(adminInvitation)
      .innerJoin(adminInvitationDelivery, eq(adminInvitationDelivery.invitationId, adminInvitation.id))
      .where(eq(adminInvitation.id, invitationId))
      .limit(1);
    const now = new Date();
    if (
      !current ||
      current.status !== "pending" ||
      current.expiresAt <= now ||
      current.deliveredAt ||
      (current.claimedUntil && current.claimedUntil > now) ||
      (current.role !== "owner" && current.role !== "staff")
    ) {
      return null;
    }
    const tokenHash = hashToken(token);
    await tx.update(adminInvitation).set({ tokenHash }).where(eq(adminInvitation.id, invitationId));
    await tx
      .update(adminInvitationDelivery)
      .set({
        attempts: sql`${adminInvitationDelivery.attempts} + 1`,
        claimedUntil: new Date(now.getTime() + 2 * 60 * 1000),
        lastAttemptAt: now,
        lastError: null,
      })
      .where(eq(adminInvitationDelivery.invitationId, invitationId));
    return { ...current, tokenHash, role: current.role };
  });
  if (!claim) return false;

  let delivery: DeliveryResult;
  try {
    delivery = await sendAdminInviteEmail(claim, token, claim.role);
  } catch (error) {
    console.error("Admin invitation email delivery failed", error);
    delivery = { ok: false };
  }

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"admin-invite:" + claim.email}, 0))`);
    const [current] = await tx
      .select({
        status: adminInvitation.status,
        expiresAt: adminInvitation.expiresAt,
        tokenHash: adminInvitation.tokenHash,
        revision: adminInvitation.revision,
      })
      .from(adminInvitation)
      .where(eq(adminInvitation.id, invitationId))
      .limit(1);
    if (!current || current.tokenHash !== claim.tokenHash) return false;
    if (current.status !== "pending" || current.expiresAt <= new Date()) {
      await tx
        .update(adminInvitationDelivery)
        .set({ claimedUntil: null, lastError: "Invitation is no longer active." })
        .where(eq(adminInvitationDelivery.invitationId, invitationId));
      return false;
    }
    if (!delivery.ok) {
      await tx
        .update(adminInvitationDelivery)
        .set({ claimedUntil: null, lastError: "Email delivery failed." })
        .where(eq(adminInvitationDelivery.invitationId, invitationId));
      return false;
    }
    await tx
      .update(adminInvitationDelivery)
      .set({ deliveredAt: new Date(), claimedUntil: null, lastError: null })
      .where(eq(adminInvitationDelivery.invitationId, invitationId));
    await tx
      .update(adminInvitation)
      .set({ status: "revoked" })
      .where(
        and(
          eq(adminInvitation.email, claim.email),
          eq(adminInvitation.status, "pending"),
          lt(adminInvitation.revision, current.revision),
        ),
      );
    return true;
  });
}

export async function inviteAdmin(
  input: { name: unknown; email: unknown; role: unknown },
): Promise<InvitationResult<{ invitationId: string; delivered: boolean }>> {
  const inviter = await requireOwner();
  if (inviter.role !== "owner") return fail("Only the owner can invite admin users.");

  const name = typeof input.name === "string" ? input.name.trim().slice(0, 100) : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase().slice(0, 254) : "";
  const role = input.role === "owner" || input.role === "staff" ? input.role : null;
  if (!name) return fail("Enter a name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email.");
  if (!role) return fail("Choose a role.");

  const id = generateRandomString(32);
  const outcome = await getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"admin-invite:" + email}, 0))`);
    const existing = await tx.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
    if (existing.length) return fail("An account already exists for this email.");
    const [latest] = await tx.select({ revision: max(adminInvitation.revision) }).from(adminInvitation).where(eq(adminInvitation.email, email));
    await tx.insert(adminInvitation).values({
      id,
      name,
      email,
      role,
      revision: (latest?.revision ?? 0) + 1,
      tokenHash: hashToken(randomBytes(32).toString("base64url")),
      invitedBy: inviter.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
    });
    await tx.insert(adminInvitationDelivery).values({ invitationId: id });
    return { ok: true as const };
  });
  if (!outcome.ok) return outcome;
  let delivered = false;
  try {
    delivered = await deliverInvitation(id);
  } catch (error) {
    console.error("Admin invitation delivery job failed", error);
  }
  revalidatePath("/admin/settings/account");
  return { ok: true, invitationId: id, delivered };
}

export async function listAdminInvitations() {
  const inviter = await requireOwner();
  if (inviter.role !== "owner") throw new Error("Owner access required.");
  const db = getDb();
  const rows = await db
    .select({
      id: adminInvitation.id,
      name: adminInvitation.name,
      email: adminInvitation.email,
      role: adminInvitation.role,
      status: adminInvitation.status,
      expiresAt: adminInvitation.expiresAt,
      createdAt: adminInvitation.createdAt,
      deliveryJobId: adminInvitationDelivery.invitationId,
      attempts: adminInvitationDelivery.attempts,
      claimedUntil: adminInvitationDelivery.claimedUntil,
      deliveredAt: adminInvitationDelivery.deliveredAt,
      lastError: adminInvitationDelivery.lastError,
    })
    .from(adminInvitation)
    .leftJoin(adminInvitationDelivery, eq(adminInvitationDelivery.invitationId, adminInvitation.id))
    .orderBy(desc(adminInvitation.revision), desc(adminInvitation.createdAt));
  const now = new Date();
  return rows.map((row) => ({
    ...row,
    canRetry:
      !!row.deliveryJobId &&
      row.status === "pending" &&
      !row.deliveredAt &&
      (!row.claimedUntil || row.claimedUntil <= now),
  }));
}

export async function retryAdminInvitationDelivery(invitationId: string): Promise<InvitationResult<{ delivered: boolean }>> {
  const inviter = await requireOwner();
  if (inviter.role !== "owner") return fail("Only the owner can retry invitation delivery.");
  if (!/^[A-Za-z0-9_-]{32}$/.test(invitationId)) return fail("Invalid invitation.");
  const delivered = await deliverInvitation(invitationId);
  revalidatePath("/admin/settings/account");
  return { ok: true, delivered };
}

export async function revokeAdminInvitation(id: string): Promise<InvitationResult> {
  const inviter = await requireOwner();
  if (inviter.role !== "owner") return fail("Only the owner can revoke admin invitations.");
  if (!/^[A-Za-z0-9_-]{32}$/.test(id)) return fail("Invalid invitation.");
  await getDb().transaction(async (tx) => {
    const [initial] = await tx.select({ email: adminInvitation.email }).from(adminInvitation).where(eq(adminInvitation.id, id)).limit(1);
    if (!initial) return;
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"admin-invite:" + initial.email}, 0))`);
    const [current] = await tx.select({ status: adminInvitation.status }).from(adminInvitation).where(eq(adminInvitation.id, id)).limit(1);
    if (current?.status === "pending") {
      await tx.update(adminInvitation).set({ status: "revoked" }).where(and(eq(adminInvitation.id, id), eq(adminInvitation.status, "pending")));
      await tx
        .update(adminInvitationDelivery)
        .set({ claimedUntil: null, lastError: "Invitation revoked." })
        .where(eq(adminInvitationDelivery.invitationId, id));
    }
  });
  revalidatePath("/admin/settings/account");
  return { ok: true };
}
