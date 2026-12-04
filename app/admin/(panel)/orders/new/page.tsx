import type { Metadata } from "next";
import { NewOrder } from "../../../_views/NewOrder";

export const metadata: Metadata = { title: "Record an order" };

export default function NewOrderPage() {
  return <NewOrder />;
}
