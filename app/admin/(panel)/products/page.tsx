import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductList } from "../../_views/Products";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  // The list reads filters from the address (e.g. ?stock=low from the home screen).
  return (
    <Suspense>
      <ProductList />
    </Suspense>
  );
}
