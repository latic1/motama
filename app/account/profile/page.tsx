import type { Metadata } from "next";
import { AccountProfile } from "../../components/account/AccountPages";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Profile - Mottama",
  robots: { index: false },
};

export default function AccountProfilePage() {
  return (
    <SiteShell perks={false}>
      <AccountProfile />
    </SiteShell>
  );
}
