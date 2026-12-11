import type { Metadata } from "next";
import { CollectionPage } from "../components/CollectionPage";
import { womenProducts } from "../data/products";

export const metadata: Metadata = {
  title: "Women - Mottama",
};

export default function WomenPage() {
  return (
    <CollectionPage
      name="Women"
      title="Women collection"
      products={womenProducts}
    />
  );
}
