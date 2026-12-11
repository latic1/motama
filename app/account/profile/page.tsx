import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLoading } from "../../components/account/AccountShell";
import { ProfileRoute } from "../../components/account/AccountRoutes";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Profile - Mottama",
  robots: { index: false },
};

export default function AccountProfilePage() {
  return (
    <SiteShell perks={false}>
      <Suspense fallback={<AccountLoading />}>
        <ProfileRoute />
      </Suspense>
    </SiteShell>
  );
}
