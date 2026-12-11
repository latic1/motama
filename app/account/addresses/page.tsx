import type { Metadata } from "next";
import { AccountAddresses } from "../../components/account/AccountPages";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Addresses - Mottama",
  robots: { index: false },
};

export default function AccountAddressesPage() {
  return (
    <SiteShell perks={false}>
      <AccountAddresses />
    </SiteShell>
  );
}
