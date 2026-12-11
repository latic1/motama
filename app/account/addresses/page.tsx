import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLoading } from "../../components/account/AccountShell";
import { AddressesRoute } from "../../components/account/AccountRoutes";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Addresses - Mottama",
  robots: { index: false },
};

export default function AccountAddressesPage() {
  return (
    <SiteShell perks={false}>
      <Suspense fallback={<AccountLoading />}>
        <AddressesRoute />
      </Suspense>
    </SiteShell>
  );
}
