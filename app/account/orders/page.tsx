import type { Metadata } from "next";
import { AccountOrders } from "../../components/account/AccountPages";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Orders - Mottama",
  robots: { index: false },
};

export default function AccountOrdersPage() {
  return (
    <SiteShell perks={false}>
      <AccountOrders />
    </SiteShell>
  );
}
