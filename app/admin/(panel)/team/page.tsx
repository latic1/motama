import type { Metadata } from "next";
import { TeamPage } from "../../_views/Team";
import { listAdminInvitations } from "../../_lib/invitation-actions";
import { requireOwner } from "../../_lib/owner";
import { Card, PageHeader } from "../../_components/ui";

export const metadata: Metadata = { title: "Team" };

export default async function Page() {
  const currentUser = await requireOwner();
  if (currentUser.role !== "owner") {
    return (
      <>
        <PageHeader title="Team" />
        <Card title="Owners only">
          <p className="text-sm text-muted-foreground">Only an owner can invite or manage admin team members.</p>
        </Card>
      </>
    );
  }
  const invitations = await listAdminInvitations();
  return <TeamPage initialInvitations={invitations} />;
}
