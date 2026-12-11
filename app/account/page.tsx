import type { Metadata } from "next";
import { AccountOverview } from "../components/account/AccountPages";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  title: "My account - Mottama",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <SiteShell perks={false}>
      <AccountOverview />
    </SiteShell>
  );
}
