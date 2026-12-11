import type { Metadata } from "next";
import { CollectionPage } from "../components/CollectionPage";
import { getCollectionProducts } from "../lib/catalog";

export const metadata: Metadata = {
  title: "Women - Mottama",
};

export default async function WomenPage() {
  const products = await getCollectionProducts("women");
  return (
    <CollectionPage
      name="Women"
      title="Women collection"
      products={products}
    />
  );
}
