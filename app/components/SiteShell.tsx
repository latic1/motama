import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { ShopCatalogProvider } from "./ShopCatalog";
import { getShopCatalog } from "../lib/catalog";
import { ShippingCards } from "./sections";

/** Header on top; perks and footer below — shared by every page. */
export async function SiteShell({
  children,
  perks = true,
}: {
  children: ReactNode;
  /** Product pages leave out the shipping/returns perks row. */
  perks?: boolean;
}) {
  // Comes with every page (cached until the admin saves), so the cart, search
  // and favourites always match the products on the page being viewed. The
  // root layout isn't re-fetched when shoppers move between pages.
  const catalog = await getShopCatalog();
  return (
    <ShopCatalogProvider catalog={catalog}>
      <div className="flex w-full flex-1 flex-col bg-white">
        <Header />
        <main className="flex w-full flex-col">{children}</main>
        {perks && <ShippingCards />}
        <Footer />
      </div>
    </ShopCatalogProvider>
  );
}
