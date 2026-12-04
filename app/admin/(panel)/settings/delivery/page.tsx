import type { Metadata } from "next";
import { DeliverySettings } from "../../../_views/Settings";

export const metadata: Metadata = { title: "Delivery" };

export default function Page() {
  return <DeliverySettings />;
}
