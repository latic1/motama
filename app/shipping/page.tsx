import type { Metadata } from "next";
import { InfoPageLayout } from "../components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Shipping - Mottama",
};

export default function ShippingPage() {
  return <InfoPageLayout slug="shipping" />;
}
