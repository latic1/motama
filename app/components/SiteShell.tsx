import type { ReactNode } from "react";
import { getShopCatalog } from "../lib/catalog";
import { getShopContent } from "../lib/content";
import { chartView } from "../lib/content-types";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { ShippingCards } from "./sections";
import { ShopCatalogProvider } from "./ShopCatalog";
import { ShopContentProvider } from "./ShopContent";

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
  const [catalog, { content, rates }] = await Promise.all([getShopCatalog(), getShopContent()]);
  const { site } = content;
  return (
    <ShopCatalogProvider catalog={catalog}>
      <ShopContentProvider
        value={{
          rates,
          site,
          sizeCharts: { women: chartView("women", content.sizeCharts.women), men: chartView("men", content.sizeCharts.men) },
          policies: content.policies.filter((p) => p.slug === "shipping" || p.slug === "returns"),
        }}
      >
        <div className="flex w-full flex-1 flex-col bg-white">
          {site.announcement.on && site.announcement.text.trim() && (
            <p className="gutter w-full bg-black py-2 text-center text-sm leading-[1.5] text-white">
              {site.announcement.text}
            </p>
          )}
          <Header />
          <main className="flex w-full flex-col">{children}</main>
          {perks && <ShippingCards perks={content.home.perks} />}
          <Footer socials={site.socials} />
        </div>
      </ShopContentProvider>
    </ShopCatalogProvider>
  );
}
