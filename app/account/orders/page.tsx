import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountLoading } from "../../components/account/AccountShell";
import { OrdersRoute } from "../../components/account/AccountRoutes";
import { SiteShell } from "../../components/SiteShell";

export const metadata: Metadata = {
  title: "Orders - Mottama",
  robots: { index: false },
};

export default function AccountOrdersPage() {
  return (
    <SiteShell perks={false}>
      <Suspense fallback={<AccountLoading />}>
        <OrdersRoute />
      </Suspense>
    </SiteShell>
  );
}
