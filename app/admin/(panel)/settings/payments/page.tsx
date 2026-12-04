import type { Metadata } from "next";
import { PaymentSettings } from "../../../_views/Settings";

export const metadata: Metadata = { title: "Payments" };

export default function Page() {
  return <PaymentSettings />;
}
