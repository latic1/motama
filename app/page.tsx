import Link from "next/link";
import { OurCollections } from "./components/OurCollections";
import { SiteShell } from "./components/SiteShell";
import {
  Hero,
  NewCollection,
  ProductGrid,
  SectionTitle,
} from "./components/sections";
import { getShopCatalog } from "./lib/catalog";

// Two full rows on desktop (4 across) and on tablet (3 across); the rest
// live on /all-products.
const HOME_PRODUCT_COUNT = 8;

export default async function Home() {
  // Newest first.
  const { products } = await getShopCatalog();
  return (
    <SiteShell>
      <Hero />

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

      <OurCollections />
      <NewCollection />
    </SiteShell>
  );
}
