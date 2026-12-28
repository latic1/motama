import type { Metadata } from "next";
import { AccountSettings } from "../../../_views/Settings";
import { listAdminInvitations } from "../../../_lib/invitation-actions";
import { requireOwner } from "../../../_lib/owner";

export const metadata: Metadata = { title: "Your account" };

export default async function Page() {
  const currentUser = await requireOwner();
  const canManageInvitations = currentUser.role === "owner";
  const invitations = canManageInvitations ? await listAdminInvitations() : [];
  return <AccountSettings initialInvitations={invitations} canManageInvitations={canManageInvitations} />;
}
