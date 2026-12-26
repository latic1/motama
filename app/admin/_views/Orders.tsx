"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { PlusIcon } from "../_components/icons";
import { Chips, Empty, listClass, PageHeader, SearchBox, Select } from "../_components/ui";
import { phoneDigits } from "../_lib/format";
import { useAdmin } from "../_lib/store";
import type { Order } from "../_lib/types";
import { OrderLine } from "./Dashboard";

type Show = "open" | "awaiting" | "new" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled" | "all";

const matches: Record<Show, (o: Order) => boolean> = {
  open: (o) => !o.cancelled && o.stage !== "delivered",
  awaiting: (o) => !o.cancelled && o.payment.status === "awaiting",
  new: (o) => !o.cancelled && o.stage === "new" && o.payment.status === "paid",
  confirmed: (o) => !o.cancelled && o.stage === "confirmed",
  packed: (o) => !o.cancelled && o.stage === "packed",
  shipped: (o) => !o.cancelled && o.stage === "shipped",
  delivered: (o) => !o.cancelled && o.stage === "delivered",
  cancelled: (o) => o.cancelled,
  all: () => true,
};

export function OrderList() {
  const { orders, customers, settings } = useAdmin();
  const params = useSearchParams();
  const initial = params.get("show") as Show | null;
  const [show, setShow] = useState<Show>(initial && initial in matches ? initial : "open");
  const [query, setQuery] = useState("");
  const [zone, setZone] = useState("all");

  const nameOf = (o: Order) => customers.find((c) => c.id === o.customerId)?.name ?? o.address.name;
  const q = query.trim().toLowerCase();
  const qDigits = phoneDigits(q);
  const list = orders
    .filter(matches[show])
    .filter((o) => zone === "all" || o.zoneId === zone)
    .filter(
      (o) =>
        !q ||
        String(o.number).includes(q.replace("#", "")) ||
        nameOf(o).toLowerCase().includes(q) ||
        (qDigits.length >= 4 && phoneDigits(o.address.phone).includes(qDigits)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const count = (s: Show) => orders.filter(matches[s]).length;
  const chip = (value: Show, label: string) => ({ value, label, count: count(value) });

  return (
    <>
      <PageHeader
        title="Orders"
        actions={
          <Link href="/admin/orders/new" className={buttonVariants()}>
            <PlusIcon className="size-5" />
            Record an order
          </Link>
        }
      />
      <div className="flex flex-col gap-3">
        <Chips
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            chip("open", "Open"),
            chip("awaiting", "Waiting for MoMo"),
            chip("new", "To confirm"),
            chip("confirmed", "To pack"),
            chip("packed", "To ship"),
            chip("shipped", "Shipped"),
            chip("delivered", "Delivered"),
            chip("cancelled", "Cancelled"),
            chip("all", "All"),
          ]}
        />
        <div className="flex flex-col gap-2 md:flex-row md:items-end">
          <SearchBox value={query} onChange={setQuery} placeholder="Order number, name or phone" />
          <Select
            label="Delivery zone"
            className="md:w-52"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            options={[{ value: "all", label: "All zones" }, ...settings.zones.map((z) => ({ value: z.id, label: z.name }))]}
          />
        </div>
        {list.length === 0 ? (
          <Empty title={orders.length ? "No orders here" : "No orders yet"}>
            {orders.length
              ? "Nothing matches this filter. Try “All”."
              : "Orders from the website appear here. Record WhatsApp or market sales with “Record an order”."}
          </Empty>
        ) : (
          <ul className={`${listClass} px-3 md:px-4`}>
            {list.map((o) => (
              <OrderLine key={o.id} o={o} name={nameOf(o)} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
