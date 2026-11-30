import type { Product } from "../data/products";
import { SiteShell } from "./SiteShell";
import { Breadcrumb, ProductGrid, SectionTitle } from "./sections";

export function CollectionPage({
  name,
  title,
  products,
}: {
  name: string;
  title: string;
  products: Product[];
}) {
  return (
    <SiteShell>
      <Breadcrumb current={name} className="pt-4" />
      <SectionTitle title={title} />
      <ProductGrid products={products} />
    </SiteShell>
  );
}
