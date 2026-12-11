"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ChatIcon, MailIcon, PhoneIcon } from "../_components/icons";
import { nextStage, OrderProgress, PaymentBadge, stageLabel } from "../_components/OrderProgress";
import {
  Badge,
  btn,
  Card,
  Checkbox,
  ConfirmButton,
  Detail,
  Empty,
  MoneyField,
  PageHeader,
  TextArea,
  TextField,
  Thumb,
} from "../_components/ui";
import { cedis, dateTime, money, orderSubtotal, orderTotal, phoneDigits } from "../_lib/format";
import { admin, useAdmin } from "../_lib/store";
import type { Order } from "../_lib/types";

const SOURCE: Record<Order["source"], string> = {
  website: "Website",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  market: "Market or pop-up",
  phone: "Phone call",
};
const METHOD: Record<Order["payment"]["method"], string> = {
  momo: "Mobile Money (online)",
  card: "Card",
  "momo-manual": "Mobile Money transfer",
  cash: "Cash",
};

const now = () => new Date().toISOString();

/** Changes one order and adds a line to its history. */
function change(o: Order, patch: Partial<Order>, text: string) {
  admin.update((s) => ({
    ...s,
    orders: s.orders.map((x) =>
      x.id === o.id ? { ...x, ...patch, timeline: [...x.timeline, { at: now(), text, by: "Owner" }] } : x,
    ),
  }));
}

export function OrderDetailRoute() {
  const { id } = useParams<{ id: string }>();
  const { orders } = useAdmin();
  const o = orders.find((x) => x.id === id);
  if (!o)
    return (
      <>
        <PageHeader title="Order not found" back={{ href: "/admin/orders", label: "Orders" }} />
        <Empty title="This order doesn't exist">Check the order number and search for it in Orders.</Empty>
      </>
    );
  return <OrderDetail key={o.id} o={o} />;
}

function OrderDetail({ o }: { o: Order }) {
  const { customers, settings } = useAdmin();
  const customer = customers.find((c) => c.id === o.customerId);
  const zone = settings.zones.find((z) => z.id === o.zoneId);
  const next = nextStage(o);
  const [tracking, setTracking] = useState(o.tracking);
  const notify = settings.notifications;
  const [tell, setTell] = useState(true);
  const [reference, setReference] = useState("");
  const [refund, setRefund] = useState<number | null>(null);
  const [refundWhy, setRefundWhy] = useState("");
  const [restock, setRestock] = useState(true);
  const [note, setNote] = useState("");

  const total = orderTotal(o);
  const refundable = total - o.payment.refunded;
  const paidUp = o.payment.status !== "awaiting" && o.payment.status !== "unpaid";
  const channels = (event: keyof typeof notify) =>
    (["whatsapp", "sms", "email"] as const)
      .filter((c) => notify[event][c] && (c !== "email" || customer?.email))
      .map((c) => ({ whatsapp: "WhatsApp", sms: "SMS", email: "email" })[c]);
  const nextEvent = next?.id === "shipped" ? "shipped" : next?.id === "delivered" ? "delivered" : null;
  const nextChannels = nextEvent ? channels(nextEvent) : [];

  const advance = () => {
    if (!next) return;
    const msg = tell && nextChannels.length ? ` · Customer told by ${nextChannels.join(", ")} (preview: not sent)` : "";
    change(o, { stage: next.id, tracking: next.id === "shipped" ? tracking : o.tracking }, `${next.action.replace("Mark as", "Marked as").replace("Confirm order", "Order confirmed")}${msg}`);
  };

  return (
    <>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        eyebrow={`${dateTime(o.createdAt)} · ${SOURCE[o.source]}`}
        title={
          <span className="flex flex-wrap items-center gap-3">
            Order #{o.number}
            {o.cancelled ? <Badge tone="bad">Cancelled</Badge> : <PaymentBadge status={o.payment.status} />}
          </span>
        }
      />

      <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4 md:gap-6">
          {/* The next step comes first, so the daily job is one tap */}
          <Card title={stageLabel(o)}>
            <OrderProgress o={o} size="large" />
            {o.payment.status === "awaiting" && !o.cancelled ? (
              <div className="flex flex-col gap-3 rounded-[2px] bg-ribbon/40 p-3">
                <p className="text-[15px]">
                  The customer said they&apos;d pay <strong className="font-semibold">{cedis(total)}</strong> by Mobile Money.
                  Check your MoMo, then enter the transaction ID.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <TextField
                    label="MoMo transaction ID"
                    className="flex-1"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g. 7012345678"
                  />
                  <button
                    type="button"
                    className={btn.primary}
                    disabled={!reference.trim()}
                    onClick={() =>
                      change(o, { payment: { ...o.payment, status: "paid", reference: reference.trim() } }, `Marked as paid by Mobile Money (${reference.trim()})`)
                    }
                  >
                    Mark as paid
                  </button>
                </div>
              </div>
            ) : (
              next && (
                <div className="flex flex-col gap-3">
                  {next.id === "shipped" && (
                    <TextField
                      label="Tracking or waybill number"
                      value={tracking}
                      onChange={(e) => setTracking(e.target.value)}
                      placeholder="e.g. VIP waybill 55821, rider's name, DHL number"
                      hint="Optional. The customer sees it in their account."
                    />
                  )}
                  {nextChannels.length > 0 && (
                    <Checkbox
                      label={`Tell the customer by ${nextChannels.join(", ")}`}
                      checked={tell}
                      onChange={setTell}
                    />
                  )}
                  <button type="button" className={`${btn.primary} sm:self-start`} onClick={advance}>
                    {next.action}
                  </button>
                </div>
              )
            )}
          </Card>

          <Card title={`Items (${o.items.reduce((n, it) => n + it.qty, 0)})`}>
            <ul className="-my-2 divide-y divide-black/10">
              {o.items.map((it, i) => (
                <li key={i} className="flex gap-3 py-3">
                  <Thumb src={it.photo} size={56} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Link href={`/admin/products/${it.productId}`} className="text-[15px] font-medium hover:underline">
                      {it.name}
                    </Link>
                    <span className="text-[14px] text-muted">
                      Size {it.size} · {it.qty} × {cedis(it.price)}
                    </span>
                    {it.note && (
                      <p className="mt-1 rounded-[2px] border-l-2 border-black bg-surface px-2.5 py-1.5 text-[14px]">
                        <span className="text-muted">Customer&apos;s note: </span>
                        {it.note}
                      </p>
                    )}
                  </div>
                  <span className="text-[15px] font-medium tabular-nums">{cedis(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-1.5 border-t border-black/10 pt-3 text-[15px]">
              {(
                [
                  ["Items", orderSubtotal(o)],
                  o.discount ? ["Discount", -o.discount] : null,
                  ["Delivery", o.delivery],
                  o.duties ? ["Import duties", o.duties] : null,
                ].filter(Boolean) as [string, number][]
              ).map(([label, v]) => (
                <div key={label} className="flex justify-between">
                  <dt className="text-muted">{label}</dt>
                  <dd className="tabular-nums">{v < 0 ? `−${cedis(-v)}` : v === 0 ? "Free" : cedis(v)}</dd>
                </div>
              ))}
              <div className="flex justify-between pt-1 text-[17px] font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{cedis(total)}</dd>
              </div>
              {o.payment.refunded > 0 && (
                <div className="flex justify-between text-sale">
                  <dt>Refunded</dt>
                  <dd className="tabular-nums">−{cedis(o.payment.refunded)}</dd>
                </div>
              )}
              {o.shownCurrency !== "GHS" && (
                <p className="pt-1 text-[13px] text-muted">
                  The customer shopped in {o.shownCurrency}: about {money(Math.round(total / o.shownRate), o.shownCurrency)} at{" "}
                  {money(1, o.shownCurrency)} = {cedis(o.shownRate)}.
                </p>
              )}
            </dl>
          </Card>

          <Card title="Notes and history">
            <div className="flex flex-col gap-2">
              <TextArea label="Add a note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} hint="Only you see notes." />
              <button
                type="button"
                className={`${btn.secondary} self-start`}
                disabled={!note.trim()}
                onClick={() => {
                  admin.update((s) => ({
                    ...s,
                    orders: s.orders.map((x) => (x.id === o.id ? { ...x, notes: [...x.notes, { at: now(), text: note.trim(), by: "Owner" }] } : x)),
                  }));
                  setNote("");
                }}
              >
                Save note
              </button>
            </div>
            <ol className="flex flex-col">
              {[...o.notes.map((n) => ({ ...n, note: true })), ...o.timeline.map((t) => ({ ...t, note: false }))]
                .sort((a, b) => b.at.localeCompare(a.at))
                .map((t, i) => (
                  <li key={i} className="relative flex gap-3 pb-4 pl-5 before:absolute before:top-2 before:bottom-0 before:left-[3px] before:w-px before:bg-black/10 last:pb-0 last:before:hidden">
                    <span className={`absolute top-1.5 left-0 size-[7px] rounded-full ${t.note ? "bg-ribbon ring-1 ring-black/40" : "bg-black"}`} />
                    <div className="flex flex-col gap-0.5">
                      <p className={`text-[15px] ${t.note ? "rounded-[2px] bg-surface px-2 py-1" : ""}`}>{t.text}</p>
                      <p className="text-[12px] text-muted">
                        {dateTime(t.at)}
                        {t.by ? ` · ${t.by}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
            </ol>
          </Card>
        </div>

        <div className="flex flex-col gap-4 md:gap-6">
          <Card title="Customer">
            <div className="flex flex-col gap-0.5">
              {customer ? (
                <Link href={`/admin/customers/${customer.id}`} className="text-[15px] font-medium hover:underline">
                  {customer.name}
                </Link>
              ) : (
                <span className="text-[15px] font-medium">{o.address.name}</span>
              )}
              <span className="text-[14px] text-muted">{o.address.phone}</span>
              {customer?.email && <span className="text-[14px] text-muted">{customer.email}</span>}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <a href={`https://wa.me/${phoneDigits(o.address.phone)}`} target="_blank" rel="noreferrer" className={`${btn.secondary} px-2`}>
                <ChatIcon className="size-5" />
                <span className="sr-only sm:not-sr-only">WhatsApp</span>
              </a>
              <a href={`tel:+${phoneDigits(o.address.phone)}`} className={`${btn.secondary} px-2`}>
                <PhoneIcon className="size-5" />
                <span className="sr-only sm:not-sr-only">Call</span>
              </a>
              {customer?.email ? (
                <a href={`mailto:${customer.email}?subject=Your Mottama order %23${o.number}`} className={`${btn.secondary} px-2`}>
                  <MailIcon className="size-5" />
                  <span className="sr-only sm:not-sr-only">Email</span>
                </a>
              ) : (
                <span />
              )}
            </div>
          </Card>

          <Card title="Delivery">
            <dl className="flex flex-col gap-3">
              <Detail label="Zone">{zone ? `${zone.name} · ${zone.time}` : "Unknown zone"}</Detail>
              <Detail label="Address">
                {[o.address.line1, o.address.city, o.address.region, o.address.country].filter(Boolean).join(", ")}
              </Detail>
              {o.address.country === "Ghana" && (
                <>
                  <Detail label="GhanaPost GPS">{o.address.gps}</Detail>
                  <Detail label="Landmark">{o.address.landmark}</Detail>
                </>
              )}
              {o.tracking && <Detail label="Tracking or waybill">{o.tracking}</Detail>}
            </dl>
          </Card>

          <Card title="Payment">
            <dl className="flex flex-col gap-3">
              <Detail label="Method">{METHOD[o.payment.method]}</Detail>
              <Detail label="Reference">{o.payment.reference}</Detail>
            </dl>
            {paidUp && refundable > 0 && !o.cancelled && (
              <details className="group border-t border-black/10 pt-3">
                <summary className="flex h-11 cursor-pointer list-none items-center text-[15px] font-medium underline-offset-4 hover:underline">
                  Give a refund
                </summary>
                <div className="flex flex-col gap-3 pt-2">
                  <MoneyField
                    label="Amount"
                    value={refund}
                    onChange={setRefund}
                    hint={`Up to ${cedis(refundable)}.`}
                  />
                  <TextField label="Reason" value={refundWhy} onChange={(e) => setRefundWhy(e.target.value)} placeholder="e.g. Wrong size, returned" />
                  <p className="text-[13px] text-muted">
                    Once a payment provider is connected, this sends the money back. For now it only records the refund.
                  </p>
                  <button
                    type="button"
                    className={btn.primary}
                    disabled={!refund || refund > refundable}
                    onClick={() => {
                      const refunded = o.payment.refunded + (refund ?? 0);
                      change(
                        o,
                        { payment: { ...o.payment, refunded, status: refunded >= total ? "refunded" : "partly-refunded" } },
                        `Refunded ${cedis(refund ?? 0)}${refundWhy ? `: ${refundWhy}` : ""}`,
                      );
                      setRefund(null);
                      setRefundWhy("");
                    }}
                  >
                    Record refund
                  </button>
                </div>
              </details>
            )}
          </Card>

          {!o.cancelled && o.stage !== "delivered" && (
            <Card title="Cancel order">
              <Checkbox label="Put the items back in stock" checked={restock} onChange={setRestock} />
              {paidUp && refundable > 0 && (
                <p className="text-[13px] text-muted">The customer has paid. Cancelling records a full refund of {cedis(refundable)}.</p>
              )}
              <ConfirmButton
                label="Cancel order"
                confirmLabel="Yes, cancel it"
                onConfirm={() =>
                  admin.update((s) => ({
                    ...s,
                    products: restock
                      ? s.products.map((p) => {
                          const qty = o.items.filter((it) => it.productId === p.id).reduce((n, it) => n + it.qty, 0);
                          return qty && p.trackStock ? { ...p, stock: p.stock + qty } : p;
                        })
                      : s.products,
                    orders: s.orders.map((x) =>
                      x.id === o.id
                        ? {
                            ...x,
                            cancelled: true,
                            payment: paidUp ? { ...x.payment, refunded: total, status: "refunded" } : x.payment,
                            timeline: [
                              ...x.timeline,
                              { at: now(), by: "Owner", text: `Order cancelled${paidUp ? " and refunded in full" : ""}${restock ? "; items back in stock" : ""}` },
                            ],
                          }
                        : x,
                    ),
                  }))
                }
              />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
