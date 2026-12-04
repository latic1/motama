import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomerRoute } from "../../../_views/Customers";

export const metadata: Metadata = { title: "Customer" };

export default function CustomerPage() {
  return (
    <Suspense>
      <CustomerRoute />
    </Suspense>
  );
}
