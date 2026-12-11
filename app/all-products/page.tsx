import type { Metadata } from "next";
import { CollectionPage } from "../components/CollectionPage";
import { allProducts } from "../data/products";

export const metadata: Metadata = {
  title: "All products - Mottama",
};

export default function AllProductsPage() {
  return (
    <CollectionPage
      name="All products"
      title="All products"
      products={allProducts}
      filterable
    />
  );
}
