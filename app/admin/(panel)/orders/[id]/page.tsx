import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderDetailRoute } from "../../../_views/OrderDetail";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage() {
  return (
    <Suspense>
      <OrderDetailRoute />
    </Suspense>
  );
}
