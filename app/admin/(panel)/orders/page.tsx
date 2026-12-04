import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderList } from "../../_views/Orders";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  // The list reads its filter from the address (e.g. ?show=awaiting from the home screen).
  return (
    <Suspense>
      <OrderList />
    </Suspense>
  );
}
