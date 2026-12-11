import type { ShopProduct as Product } from "../lib/catalog-types";
import { FilterableProductGrid } from "./ProductFilters";
import { SiteShell } from "./SiteShell";
import { Breadcrumb, ProductGrid, SectionTitle } from "./sections";

export function CollectionPage({
  name,
  title,
  products,
  filterable = false,
}: {
  name: string;
  title: string;
  products: Product[];
  /** Show the filter and sort bar above the grid. */
  filterable?: boolean;
}) {
  return (
    <SiteShell>
      <Breadcrumb current={name} className="pt-4" />
      <SectionTitle title={title} />
      {filterable ? (
        <FilterableProductGrid products={products} />
      ) : (
        <ProductGrid products={products} />
      )}
    </SiteShell>
  );
}
