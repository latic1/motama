import { Suspense } from "react";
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

async function OwnerOnly({ children }: { children: React.ReactNode }) {
  await requireOwner();
  const [catalog, sales] = await Promise.all([loadCatalog(), loadSales()]);
  return (
    <CatalogProvider catalog={{ ...catalog, ...sales }}>
      <AdminShell>{children}</AdminShell>
    </CatalogProvider>
  );
}
