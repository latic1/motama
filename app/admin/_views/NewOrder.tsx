"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseIcon, PlusIcon } from "../_components/icons";
import { btn, Card, MoneyField, PageHeader, SaveBar, Select, TextField } from "../_components/ui";
import { cedis } from "../_lib/format";
import { GHANA_REGIONS } from "../_lib/seed";
import { admin, newId, useAdmin } from "../_lib/store";
import type { Customer, Order, OrderItem } from "../_lib/types";

type Line = { productId: string; size: string; qty: number };

/** For sales made on WhatsApp, Instagram, at a market or by phone. */
export function NewOrder() {
  const router = useRouter();
  const { products, customers, settings, orders } = useAdmin();
  const forSale = products.filter((p) => p.status !== "archived");

  const [source, setSource] = useState<Order["source"]>("whatsapp");
  const [customerId, setCustomerId] = useState("");
  const [fresh, setFresh] = useState({ name: "", whatsapp: "", email: "", country: "Ghana" });
  const [lines, setLines] = useState<Line[]>([{ productId: "", size: "", qty: 1 }]);
  const [zoneId, setZoneId] = useState("pickup");
  const [delivery, setDelivery] = useState<number | null>(0);
  const [addr, setAddr] = useState({ line1: "", city: "", region: "Northern", gps: "", landmark: "" });
  const [paid, setPaid] = useState<"paid" | "awaiting">("awaiting");
  const [method, setMethod] = useState<Order["payment"]["method"]>("momo-manual");
  const [reference, setReference] = useState("");

  const items: OrderItem[] = lines.flatMap((l) => {
    const p = products.find((x) => x.id === l.productId);
    if (!p) return [];
    return [{ productId: p.id, name: p.name, photo: p.photos[0]?.src ?? "", size: l.size || p.sizes[0] || "One size", qty: l.qty, price: p.salePrice ?? p.price }];
  });
  const subtotal = items.reduce((n, it) => n + it.price * it.qty, 0);
  const total = subtotal + (delivery ?? 0);
  const existing = customers.find((c) => c.id === customerId);
  const ready = items.length > 0 && (existing || (fresh.name.trim() && fresh.whatsapp.trim())) && (paid === "awaiting" || method === "cash" || reference.trim());

  const pickZone = (id: string) => {
    setZoneId(id);
    const z = settings.zones.find((x) => x.id === id);
    setDelivery(z ? (z.freeOver !== null && subtotal >= z.freeOver ? 0 : z.price) : 0);
  };

  const create = () => {
    if (!ready) return;
    const at = new Date().toISOString();
    let cust = existing;
    const newCustomers: Customer[] = [];
    if (!cust) {
      cust = {
        id: newId("u"),
        name: fresh.name.trim(),
        whatsapp: fresh.whatsapp.trim(),
        email: fresh.email.trim(),
        country: fresh.country,
        joinedAt: at,
        promoOptIn: { on: false, at: null },
        tags: [],
        notes: "",
        currency: "GHS",
      };
      newCustomers.push(cust);
    }
    const id = newId("o");
    const order: Order = {
      id,
      number: Math.max(1000, ...orders.map((o) => o.number)) + 1,
      createdAt: at,
      source,
      customerId: cust.id,
      items,
      discount: 0,
      delivery: delivery ?? 0,
      duties: 0,
      shownCurrency: "GHS",
      shownRate: 1,
      payment: { method, status: paid, reference: reference.trim(), refunded: 0 },
      stage: "new",
      cancelled: false,
      zoneId,
      address: { name: cust.name, phone: cust.whatsapp, country: cust.country, ...addr, ...(zoneId === "pickup" ? { line1: "Collected in person", city: "", gps: "", landmark: "" } : {}) },
      tracking: "",
      notes: [],
      timeline: [
        { at, text: `Order recorded by hand (${source})`, by: "Owner" },
        ...(paid === "paid" ? [{ at, text: `Payment recorded${reference ? ` (${reference.trim()})` : ""}`, by: "Owner" }] : []),
      ],
    };
    admin.update((s) => ({
      ...s,
      customers: [...s.customers, ...newCustomers],
      orders: [order, ...s.orders],
      // Sold items come out of stock straight away.
      products: s.products.map((p) => {
        const qty = items.filter((it) => it.productId === p.id).reduce((n, it) => n + it.qty, 0);
        return qty && p.trackStock ? { ...p, stock: Math.max(0, p.stock - qty) } : p;
      }),
    }));
    router.push(`/admin/orders/${id}`);
  };

  return (
    <>
      <PageHeader back={{ href: "/admin/orders", label: "Orders" }} title="Record an order" />
      <p className="-mt-2 mb-5 max-w-xl text-[15px] text-muted">
        For sales made on WhatsApp, Instagram, at a market or over the phone, so every sale and its stock is in one place.
      </p>
      <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4 md:gap-6">
          <Card title="Items">
            {lines.map((l, i) => {
              const p = products.find((x) => x.id === l.productId);
              const set = (patch: Partial<Line>) => setLines(lines.map((x, k) => (k === i ? { ...x, ...patch } : x)));
              return (
                <div key={i} className="flex flex-col gap-2 border-b border-black/10 pb-4 last:border-0 last:pb-0 sm:flex-row sm:items-end">
                  <Select
                    label="Product"
                    className="flex-1"
                    value={l.productId}
                    onChange={(e) => set({ productId: e.target.value, size: "" })}
                    options={[{ value: "", label: "Choose…" }, ...forSale.map((x) => ({ value: x.id, label: `${x.name} · ${cedis(x.salePrice ?? x.price)}` }))]}
                  />
                  <div className="flex items-end gap-2">
                    <Select
                      label="Size"
                      className="w-32"
                      value={l.size || p?.sizes[0] || ""}
                      onChange={(e) => set({ size: e.target.value })}
                      options={(p?.sizes.length ? p.sizes : ["One size"]).map((s) => ({ value: s, label: s }))}
                    />
                    <TextField
                      label="Qty"
                      className="w-20"
                      inputMode="numeric"
                      value={l.qty}
                      onChange={(e) => set({ qty: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) })}
                    />
                    <button
                      type="button"
                      className={`${btn.icon} text-sale`}
                      disabled={lines.length === 1}
                      onClick={() => setLines(lines.filter((_, k) => k !== i))}
                      aria-label="Remove this item"
                    >
                      <CloseIcon className="size-5" />
                    </button>
                  </div>
                </div>
              );
            })}
            <button type="button" className={`${btn.secondary} self-start`} onClick={() => setLines([...lines, { productId: "", size: "", qty: 1 }])}>
              <PlusIcon className="size-5" />
              Add another item
            </button>
          </Card>

          <Card title="Customer">
            <Select
              label="Who bought it"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              options={[{ value: "", label: "New customer" }, ...customers.map((c) => ({ value: c.id, label: `${c.name} · ${c.whatsapp}` }))]}
            />
            {!existing && (
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Full name" value={fresh.name} onChange={(e) => setFresh({ ...fresh, name: e.target.value })} />
                <TextField
                  label="WhatsApp number"
                  type="tel"
                  value={fresh.whatsapp}
                  onChange={(e) => setFresh({ ...fresh, whatsapp: e.target.value })}
                  placeholder="+233 24 000 0000"
                />
                <TextField label="Email (optional)" type="email" value={fresh.email} onChange={(e) => setFresh({ ...fresh, email: e.target.value })} />
                <TextField label="Country" value={fresh.country} onChange={(e) => setFresh({ ...fresh, country: e.target.value })} />
              </div>
            )}
          </Card>

          <Card title="Delivery">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="How it gets to them"
                value={zoneId}
                onChange={(e) => pickZone(e.target.value)}
                options={[{ value: "pickup", label: "Collected in person" }, ...settings.zones.map((z) => ({ value: z.id, label: z.name }))]}
              />
              <MoneyField label="Delivery charge" value={delivery} onChange={setDelivery} />
            </div>
            {zoneId !== "pickup" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="House and street" className="sm:col-span-2" value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} />
                <TextField label="Town or city" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} />
                <Select
                  label="Region"
                  value={addr.region}
                  onChange={(e) => setAddr({ ...addr, region: e.target.value })}
                  options={[...GHANA_REGIONS.map((r) => ({ value: r, label: r })), { value: "", label: "Outside Ghana" }]}
                />
                <TextField label="GhanaPost GPS" value={addr.gps} onChange={(e) => setAddr({ ...addr, gps: e.target.value.toUpperCase() })} placeholder="e.g. NT-0123-4567" />
                <TextField label="Landmark" value={addr.landmark} onChange={(e) => setAddr({ ...addr, landmark: e.target.value })} placeholder="e.g. Behind the Total station" />
              </div>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4 md:gap-6">
          <Card title="Where the sale happened">
            <Select
              label="Sold on"
              value={source}
              onChange={(e) => setSource(e.target.value as Order["source"])}
              options={[
                { value: "whatsapp", label: "WhatsApp" },
                { value: "instagram", label: "Instagram" },
                { value: "market", label: "Market or pop-up" },
                { value: "phone", label: "Phone call" },
              ]}
            />
          </Card>
          <Card title="Payment">
            <div role="radiogroup" aria-label="Payment" className="grid grid-cols-2 gap-2">
              {(
                [
                  ["awaiting", "Not paid yet"],
                  ["paid", "Paid"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={paid === v}
                  onClick={() => setPaid(v)}
                  className={`h-11 cursor-pointer rounded-[2px] border text-[15px] font-medium ${paid === v ? "border-black bg-black text-white" : "border-black/15 hover:border-black"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <Select
              label="Method"
              value={method}
              onChange={(e) => setMethod(e.target.value as Order["payment"]["method"])}
              options={[
                { value: "momo-manual", label: "Mobile Money transfer" },
                { value: "cash", label: "Cash" },
              ]}
            />
            {paid === "paid" && method !== "cash" && (
              <TextField label="MoMo transaction ID" value={reference} onChange={(e) => setReference(e.target.value)} />
            )}
            <dl className="flex flex-col gap-1 border-t border-black/10 pt-3 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-muted">Items</dt>
                <dd className="tabular-nums">{cedis(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd className="tabular-nums">{delivery ? cedis(delivery) : "Free"}</dd>
              </div>
              <div className="flex justify-between text-[17px] font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{cedis(total)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
      <SaveBar dirty={!!ready} onSave={create} saveLabel="Create order" />
    </>
  );
}
