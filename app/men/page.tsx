import type { Metadata } from "next";
import { CollectionPage } from "../components/CollectionPage";
import { menProducts } from "../data/products";

export const metadata: Metadata = {
  title: "Men - Mottama",
};

export default function MenPage() {
  return (
    <CollectionPage
      name="Men"
      title="Men collection"
      products={menProducts}
    />
  );
}
