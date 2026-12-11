import Link from "next/link";
import type { ReactNode } from "react";
import { OurCollections } from "./components/OurCollections";
import { SiteShell } from "./components/SiteShell";
import {
  Hero,
  NewCollection,
  ProductGrid,
  SectionTitle,
  ShippingCards,
} from "./components/sections";
import { getShopCatalog } from "./lib/catalog";
import { getShopContent } from "./lib/content";
import type { HomeSectionId } from "./lib/content-types";

// Two full rows on desktop (4 across) and on tablet (3 across); the rest
// live on /all-products.
const HOME_PRODUCT_COUNT = 8;

export default async function Home() {
  // Newest first.
  const [{ products }, { content }] = await Promise.all([getShopCatalog(), getShopContent()]);
  const { home } = content;

  // In the order, and only the ones, chosen in Admin → Content → Home page.
  const sections: Record<HomeSectionId, ReactNode> = {
    hero: <Hero image={home.heroImage} alt={home.heroAlt} />,
    products: (
      <section className="flex w-full flex-col items-center gap-3">
        <SectionTitle title="Products" aside={<Link href="/all-products">See all</Link>} />
        <ProductGrid
          products={products.slice(0, HOME_PRODUCT_COUNT)}
          limitBelowDesktop={6}
        />
        <Link
          href="/all-products"
          className="rounded-[2px] px-6 py-2 text-base leading-[1.6] tracking-[-0.02em] ring-1 ring-black transition-colors duration-200 ring-inset hover:bg-black hover:text-white"
        >
          See all products
        </Link>
      </section>
    ),
    collections: <OurCollections />,
    new: <NewCollection label={home.newCollectionLabel} />,
    perks: <ShippingCards perks={home.perks} />,
  };

  return (
    <SiteShell perks={false}>
      {home.sections
        .filter((s) => s.visible)
        .map((s) => (
          <div key={s.id} className="contents">
            {sections[s.id]}
          </div>
        ))}
    </SiteShell>
  );
}
