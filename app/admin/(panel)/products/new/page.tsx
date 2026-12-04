import type { Metadata } from "next";
import { ProductEditor } from "../../../_views/ProductEditor";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return <ProductEditor id={null} />;
}
