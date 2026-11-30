import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetail } from "../../components/ProductDetail";
import { ProductInfoTabs } from "../../components/ProductInfoTabs";
import { RecentlyViewed } from "../../components/RecentlyViewed";
import { SiteShell } from "../../components/SiteShell";
import {
  Breadcrumb,
  ProductGrid,
  SectionTitle,
} from "../../components/sections";
import {
  allProducts,
  defaultCare,
  defaultSizes,
  getCompleteTheLook,
  getProduct,
  getDetails,
  productPhotos,
  recommendedProducts,
  sharedFaqs,
} from "../../data/products";

export function generateStaticParams() {
  return allProducts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const product = getProduct(slug);
  return { title: product ? `${product.name} - Motama` : "Motama" };
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const product = getProduct(slug);
  if (!product) notFound();

  const details = getDetails(slug);
  const images = productPhotos(slug);

  return (
    <SiteShell perks={false}>
      <Breadcrumb
        current="Product details"
        trail={[{ label: "All products", href: "/all-products" }]}
        className="hidden md:block"
      />
      <ProductDetail
        product={product}
        images={images}
        pairings={getCompleteTheLook(slug)}
        details={{
          category: details?.category ?? "Motama",
          sizes: details?.sizes ?? defaultSizes,
          demoCredit: details?.demoCredit,
        }}
      />
      <ProductInfoTabs
        description={details?.description}
        fitNote={details?.fitNote}
        alsoAvailable={details?.alsoAvailable}
        care={details?.care ?? defaultCare}
        faqs={[...(details?.faqs ?? []), ...sharedFaqs]}
      />
      <section className="flex w-full flex-col gap-3">
        <SectionTitle
          title="Maybe you like"
          aside={<Link href="/all-products">See all</Link>}
        />
        <ProductGrid
          products={recommendedProducts.filter((p) => p.slug !== slug).slice(0, 4)}
        />
      </section>
      <RecentlyViewed currentSlug={slug} />
    </SiteShell>
  );
}
