import type { Metadata } from "next";
import { CollectionPage } from "../components/CollectionPage";
import { getShopCatalog } from "../lib/catalog";

export const metadata: Metadata = {
  title: "All products - Mottama",
};

export default async function AllProductsPage() {
  const { products } = await getShopCatalog();
  return (
    <CollectionPage
      name="All products"
      title="All products"
      products={products}
      filterable
    />
  );
}
