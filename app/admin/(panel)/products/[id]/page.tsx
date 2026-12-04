import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductEditorRoute } from "../../../_views/ProductEditor";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage() {
  return (
    <Suspense>
      <ProductEditorRoute />
    </Suspense>
  );
}
