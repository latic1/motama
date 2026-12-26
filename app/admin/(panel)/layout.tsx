import { Suspense } from "react";
import { getShopContent } from "../../lib/content";
import { emailReady } from "../../lib/email";
import { AdminShell } from "../_components/AdminShell";
import { loadCatalog } from "../_lib/catalog";
import { CatalogProvider } from "../_lib/catalog-context";
import { requireOwner } from "../_lib/owner";
import { loadSales } from "../_lib/sales";

// Every admin screen except sign-in sits inside the menu and tab bar, and only
// the owner gets past this layout. Everyone else is sent to /admin/sign-in.
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-surface" aria-busy="true" />}>
      <OwnerOnly>{children}</OwnerOnly>
    </Suspense>
  );
}

const serverTime = async () => Date.now();

async function OwnerOnly({ children }: { children: React.ReactNode }) {
  await requireOwner();
  // Content and rates are what the shop shows, so the admin edits exactly that.
  const [catalog, sales, content, now] = await Promise.all([loadCatalog(), loadSales(), getShopContent(), serverTime()]);
  return (
    <CatalogProvider catalog={{ ...catalog, ...sales, ...content, now, emailReady: emailReady() }}>
      <AdminShell>{children}</AdminShell>
    </CatalogProvider>
  );
}
