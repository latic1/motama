import type { Metadata } from "next";
import { CollectionPage } from "../components/CollectionPage";
import { getCollectionProducts } from "../lib/catalog";

export const metadata: Metadata = {
  title: "Men - Mottama",
};

export default async function MenPage() {
  const products = await getCollectionProducts("men");
  return (
    <CollectionPage
      name="Men"
      title="Men collection"
      products={products}
    />
  );
}
