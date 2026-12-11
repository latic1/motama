import type { Metadata } from "next";
import { InfoPageLayout } from "../components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Order cancellation - Mottama",
};

export default function OrderCancellationPage() {
  return <InfoPageLayout slug="order-cancellation" />;
}
