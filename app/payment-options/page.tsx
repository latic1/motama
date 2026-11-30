import type { Metadata } from "next";
import { InfoPageLayout } from "../components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Payment options - Motama",
};

export default function PaymentOptionsPage() {
  return <InfoPageLayout slug="payment-options" />;
}
