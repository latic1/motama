import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetail } from "../../components/ProductDetail";
import { ProductInfoTabs } from "../../components/ProductInfoTabs";
import { RecentlyViewed } from "../../components/RecentlyViewed";
import { SiteShell } from "../../components/SiteShell";
import { Breadcrumb, ProductGrid, SectionTitle } from "../../components/sections";
import { defaultCare, sharedFaqs } from "../../data/products";
import { getShopCatalog, getShopProduct } from "../../lib/catalog";
import type { ShopProduct } from "../../lib/catalog-types";

// Live products are built ahead of time; ones added later are built on their
// first visit. Both are refreshed when the product is saved in the admin.
export async function generateStaticParams() {
  const { products } = await getShopCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

/** First sentence of the description, for search results and link previews. */
const firstSentence = (text: string) => text.match(/^.+?[.!?](\s|$)/)?.[0].trim() ?? text;

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getShopProduct(slug);
  if (!product) return { title: "Mottama" };

  const title = product.seoTitle || `${product.name} - Mottama`;
  const description =
    product.seoDescription ||
    (product.description
      ? firstSentence(product.description)
      : `${product.name}, made from cloth handwoven by women in northern Ghana.`);
  const images = product.images[0] ? [{ url: product.images[0], alt: product.alts[0] || product.name }] : [];

  return {
    title,
    description,
    openGraph: { title, description, images, type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** Two other pieces to wear with it: from the same collection first, then any. */
function pairingsFor(product: ShopProduct, all: ShopProduct[]) {
  const others = all.filter((p) => p.slug !== product.slug);
  const sameCollection = others.filter((p) => p.collections.some((c) => product.collections.includes(c)));
  return [...sameCollection, ...others.filter((p) => !sameCollection.includes(p))].slice(0, 2);
}

export default function ProductPage(props: PageProps<"/products/[slug]">) {
  // Known products are fully built ahead of time. The boundary lets Next.js
  // also build a general page for products added later, without the address.
  return (
    <SiteShell perks={false}>
      <Suspense fallback={<div className="min-h-[70vh] w-full" aria-busy="true" />}>
        <Product params={props.params} />
      </Suspense>
    </SiteShell>
  );
}

async function Product({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  const { products } = await getShopCatalog();
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const pairings = pairingsFor(product, products);
  // Products without a size chart (one size, accessories) don't show one.
  const chart = product.sizeChart === "none" ? undefined : product.sizeChart;

  return (
    <>
      <Breadcrumb
        current="Product details"
        trail={[{ label: "All products", href: "/all-products" }]}
        className="hidden md:block"
      />
      <ProductDetail
        product={product}
        images={product.images}
        pairings={pairings}
        details={{
          category: product.category || "Mottama",
          sizes: product.sizes,
          chart,
          soldOut: product.soldOut,
        }}
      />
      <ProductInfoTabs
        description={product.description || undefined}
        fitNote={product.fitNote || undefined}
        care={product.care ?? defaultCare}
        faqs={[...product.faqs, ...sharedFaqs]}
        chart={chart}
      />
      <section className="flex w-full flex-col gap-3">
        <SectionTitle title="Maybe you like" aside={<Link href="/all-products">See all</Link>} />
        <ProductGrid products={products.filter((p) => p.slug !== slug && !pairings.includes(p)).slice(0, 4)} />
      </section>
      <RecentlyViewed currentSlug={slug} />
    </>
  );
}
