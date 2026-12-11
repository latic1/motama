import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLoading } from "../components/account/AccountShell";
import { OverviewRoute } from "../components/account/AccountRoutes";
import { SiteShell } from "../components/SiteShell";

export const metadata: Metadata = {
  title: "My account - Mottama",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <SiteShell perks={false}>
      <Suspense fallback={<AccountLoading />}>
        <OverviewRoute />
      </Suspense>
    </SiteShell>
  );
}
