"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, Select, TextField } from "../_components/ui";
import {
  inviteAdmin,
  listAdminInvitations,
  retryAdminInvitationDelivery,
  revokeAdminInvitation,
} from "../_lib/invitation-actions";

export function TeamPage({
  initialInvitations,
}: {
  initialInvitations: Awaited<ReturnType<typeof listAdminInvitations>>;
}) {
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState<"staff" | "owner">("staff");
  const [inviteError, setInviteError] = useState("");
  const [invitePending, setInvitePending] = useState(false);
  const retryingInvitationIdsRef = useRef(new Set<string>());
  const [retryingInvitationIds, setRetryingInvitationIds] = useState(new Set<string>());
  const [invitations, setInvitations] = useState(initialInvitations);

  const refreshInvitations = async () => setInvitations(await listAdminInvitations());

  async function sendInvite() {
    setInvitePending(true);
    setInviteError("");
    try {
      let result;
      try {
        result = await inviteAdmin({ name: staffName, email: staffEmail, role: staffRole });
      } catch {
        setInviteError("The invitation could not be sent. Try again.");
        return;
      }
      if (!result.ok) {
        setInviteError(result.error);
        return;
      }
      setStaffName("");
      setStaffEmail("");
      if (!result.delivered) setInviteError("Invitation saved, but email delivery failed. Retry it below.");
      try {
        await refreshInvitations();
      } catch {
        setInviteError(
          result.delivered
            ? "Invitation sent, but the list could not be refreshed. Refresh the page."
            : "Invitation saved, but delivery failed and the list could not be refreshed. Refresh the page to retry.",
        );
      }
    } finally {
      setInvitePending(false);
    }
  }

  async function revokeInvite(id: string) {
    setInviteError("");
    let result;
    try {
      result = await revokeAdminInvitation(id);
    } catch {
      setInviteError("The invitation could not be revoked. Try again.");
      return;
    }
    if (!result.ok) {
      setInviteError(`The invitation could not be revoked: ${result.error}`);
      return;
    }
    try {
      await refreshInvitations();
    } catch {
      setInviteError("Invitation revoked, but the list could not be refreshed. Refresh the page.");
    }
  }

  async function retryInvite(id: string) {
    if (retryingInvitationIdsRef.current.has(id)) return;
    retryingInvitationIdsRef.current.add(id);
    setRetryingInvitationIds(new Set(retryingInvitationIdsRef.current));
    setInviteError("");
    try {
      const result = await retryAdminInvitationDelivery(id);
      if (!result.ok) {
        setInviteError(result.error);
        return;
      }
      if (!result.delivered) setInviteError("Email delivery failed again. The invitation remains available to retry.");
      try {
        await refreshInvitations();
      } catch {
        setInviteError(
          result.delivered
            ? "Invitation email sent, but the list could not be refreshed. Refresh the page."
            : "Email delivery failed and the list could not be refreshed. Refresh the page to retry.",
        );
      }
    } catch {
      setInviteError("The delivery retry could not be completed. Try again.");
    } finally {
      retryingInvitationIdsRef.current.delete(id);
      setRetryingInvitationIds(new Set(retryingInvitationIdsRef.current));
    }
  }

  return (
    <>
      <PageHeader title="Team" />
      <Card title="Invite a team member">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_140px_auto] sm:items-end">
          <TextField label="Name" value={staffName} onChange={(e) => setStaffName(e.target.value)} disabled={invitePending} />
          <TextField label="Email" type="email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} disabled={invitePending} />
          <Select
            label="Role"
            value={staffRole}
            onChange={(e) => setStaffRole(e.target.value as "staff" | "owner")}
            options={[{ value: "staff", label: "Staff" }, { value: "owner", label: "Owner" }]}
          />
          <Button type="button" onClick={sendInvite} disabled={invitePending || !staffName || !staffEmail}>
            {invitePending ? "Sending..." : "Send invite"}
          </Button>
        </div>
        {inviteError && <p className="mt-3 text-sm text-red-600">{inviteError}</p>}
      </Card>

      {invitations.length > 0 && (
        <Card title="Invitations" className="mt-4 md:mt-6">
          <div className="divide-y">
            {invitations.map((invitation) => (
              <div key={invitation.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium">
                    {invitation.name} <span className="text-muted-foreground">({invitation.email})</span>
                  </p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {invitation.role} · {invitation.status}
                    {!invitation.deliveryJobId
                      ? " · delivery status unavailable"
                      : invitation.deliveredAt
                        ? " · email sent"
                        : invitation.claimedUntil
                          ? " · delivery in progress"
                          : " · email not sent"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {invitation.canRetry && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={retryingInvitationIds.has(invitation.id)}
                      onClick={() => retryInvite(invitation.id)}
                    >
                      {retryingInvitationIds.has(invitation.id) ? "Sending..." : "Retry email"}
                    </Button>
                  )}
                  {invitation.status === "pending" && (
                    <Button type="button" variant="outline" onClick={() => revokeInvite(invitation.id)}>
                      Revoke
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
