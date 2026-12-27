"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChatIcon, MailIcon, PhoneIcon } from "../_components/icons";
import { nextStage, OrderProgress, PaymentBadge, stageLabel } from "../_components/OrderProgress";
import {
  Badge,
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
import { updateOrder, type OrderChange } from "../_lib/sales-actions";
import { useAdmin } from "../_lib/store";
import type { Order } from "../_lib/types";

const SOURCE: Record<Order["source"], string> = {
  website: "Website",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  market: "Market or pop-up",
  phone: "Phone call",
};
const METHOD: Record<NonNullable<Order["payment"]["method"]>, string> = {
  momo: "Mobile Money (online)",
  card: "Card",
  "momo-manual": "Mobile Money transfer",
  cash: "Cash",
};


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
  const [reference, setReference] = useState("");
  const [refund, setRefund] = useState<number | null>(null);
  const [refundWhy, setRefundWhy] = useState("");
  const [restock, setRestock] = useState(true);
  const [note, setNote] = useState("");

  const total = orderTotal(o);
  const refundable = total - o.payment.refunded;
  const paidUp = o.payment.status !== "awaiting" && o.payment.status !== "unpaid";
  // Saves a change to this order; the page then shows the saved order.
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const act = (change: OrderChange, after?: () => void) =>
    startTransition(async () => {
      setError(null);
      const result = await updateOrder(o.id, change);
      if (result.ok) after?.();
      else setError(result.error);
    });
  const advance = () => next && act({ kind: "advance", tracking });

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
            {error && (
              <p role="alert" className="text-[15px] text-destructive">
                {error}
              </p>
            )}
            {o.payment.status === "awaiting" && !o.cancelled ? (
              <div className="flex flex-col gap-3 rounded-md bg-ribbon/40 p-3">
                <p className="text-[15px]">
                  Waiting for <strong className="font-semibold">{cedis(total)}</strong>
                  {o.source === "website" ? " from the customer. Arrange payment with them, " : " by Mobile Money. "}
                  then check your MoMo and enter the transaction ID.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <TextField
                    label="MoMo transaction ID"
                    className="flex-1"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g. 7012345678"
                  />
                  <Button
                    type="button"
                    disabled={!reference.trim() || busy}
                    onClick={() => act({ kind: "paid", reference })}
                  >
                    Mark as paid
                  </Button>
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
                  <Button type="button" className="sm:self-start" disabled={busy} onClick={advance}>
                    {next.action}
                  </Button>
                </div>
              )
            )}
          </Card>

          <Card title={`Items (${o.items.reduce((n, it) => n + it.qty, 0)})`}>
            <ul className="-my-2 divide-y">
              {o.items.map((it, i) => (
                <li key={i} className="flex gap-3 py-3">
                  <Thumb src={it.photo} size={56} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Link href={`/admin/products/${it.productId}`} className="text-[15px] font-medium hover:underline">
                      {it.name}
                    </Link>
                    <span className="text-[14px] text-muted-foreground">
                      Size {it.size} · {it.qty} × {cedis(it.price)}
                    </span>
                    {it.note && (
                      <p className="mt-1 rounded-md border-l-2 border-black bg-muted px-2.5 py-1.5 text-[14px]">
                        <span className="text-muted-foreground">Customer&apos;s note: </span>
                        {it.note}
                      </p>
                    )}
                  </div>
                  <span className="text-[15px] font-medium tabular-nums">{cedis(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-1.5 border-t border-border pt-3 text-[15px]">
              {(
                [
                  ["Items", orderSubtotal(o)],
                  o.discount ? ["Discount", -o.discount] : null,
                  ["Delivery", o.delivery],
                  o.duties ? ["Import duties", o.duties] : null,
                ].filter(Boolean) as [string, number][]
              ).map(([label, v]) => (
                <div key={label} className="flex justify-between">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="tabular-nums">{v < 0 ? `−${cedis(-v)}` : v === 0 ? "Free" : cedis(v)}</dd>
                </div>
              ))}
              <div className="flex justify-between pt-1 text-[17px] font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{cedis(total)}</dd>
              </div>
              {o.payment.refunded > 0 && (
                <div className="flex justify-between text-destructive">
                  <dt>Refunded</dt>
                  <dd className="tabular-nums">−{cedis(o.payment.refunded)}</dd>
                </div>
              )}
              {o.shownCurrency !== "GHS" && (
                <p className="pt-1 text-[13px] text-muted-foreground">
                  The customer shopped in {o.shownCurrency}: about {money(Math.round(total / o.shownRate), o.shownCurrency)} at{" "}
                  {money(1, o.shownCurrency)} = {cedis(o.shownRate)}.
                </p>
              )}
            </dl>
          </Card>

          <Card title="Notes and history">
            <div className="flex flex-col gap-2">
              <TextArea label="Add a note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} hint="Only you see notes." />
              <Button
                type="button"
                variant="outline"
                className="self-start"
                disabled={!note.trim() || busy}
                onClick={() => act({ kind: "note", text: note }, () => setNote(""))}
              >
                Save note
              </Button>
            </div>
            <ol className="flex flex-col">
              {[...o.notes.map((n) => ({ ...n, note: true })), ...o.timeline.map((t) => ({ ...t, note: false }))]
                .sort((a, b) => b.at.localeCompare(a.at))
                .map((t, i) => (
                  <li key={i} className="relative flex gap-3 pb-4 pl-5 before:absolute before:top-2 before:bottom-0 before:left-[3px] before:w-px before:bg-black/10 last:pb-0 last:before:hidden">
                    <span className={`absolute top-1.5 left-0 size-[7px] rounded-full ${t.note ? "bg-ribbon ring-1 ring-black/40" : "bg-black"}`} />
                    <div className="flex flex-col gap-0.5">
                      <p className={`text-[15px] ${t.note ? "rounded-md bg-muted px-2 py-1" : ""}`}>{t.text}</p>
                      <p className="text-[12px] text-muted-foreground">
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
              <span className="text-[14px] text-muted-foreground">{o.address.phone}</span>
              {customer?.email && <span className="text-[14px] text-muted-foreground">{customer.email}</span>}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <a href={`https://wa.me/${phoneDigits(o.address.phone)}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", className: "px-2" })}>
                <ChatIcon className="size-5" />
                <span className="sr-only sm:not-sr-only">WhatsApp</span>
              </a>
              <a href={`tel:+${phoneDigits(o.address.phone)}`} className={buttonVariants({ variant: "outline", className: "px-2" })}>
                <PhoneIcon className="size-5" />
                <span className="sr-only sm:not-sr-only">Call</span>
              </a>
              {customer?.email ? (
                <a href={`mailto:${customer.email}?subject=Your Mottama order %23${o.number}`} className={buttonVariants({ variant: "outline", className: "px-2" })}>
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
              <Detail label="Zone">
                {zone ? `${zone.name} · ${zone.time}` : o.address.line1 === "Collected in person" ? "Collected in person" : "No zone (deleted since)"}
              </Detail>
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
              <Detail label="Method">{o.payment.method ? METHOD[o.payment.method] : "Not paid yet"}</Detail>
              <Detail label="Reference">{o.payment.reference}</Detail>
            </dl>
            {paidUp && refundable > 0 && !o.cancelled && (
              <details className="group border-t border-border pt-3">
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
                  <p className="text-[13px] text-muted-foreground">
                    Send the money back first: this only records the refund. The customer is emailed only if refund emails are switched on and email is connected in Settings.
                  </p>
                  <Button
                    type="button"
                    disabled={!refund || refund > refundable || busy}
                    onClick={() =>
                      act({ kind: "refund", amount: refund ?? 0, reason: refundWhy }, () => {
                        setRefund(null);
                        setRefundWhy("");
                      })
                    }
                  >
                    Record refund
                  </Button>
                </div>
              </details>
            )}
          </Card>

          {!o.cancelled && o.stage !== "delivered" && (
            <Card title="Cancel order">
              <Checkbox label="Put the items back in stock" checked={restock} onChange={setRestock} />
              {paidUp && refundable > 0 && (
                <p className="text-[13px] text-muted-foreground">The customer has paid. Send {cedis(refundable)} back first: cancelling only records it as refunded. The customer is emailed only if cancellation emails are switched on and email is connected in Settings.</p>
              )}
              <ConfirmButton
                label="Cancel order"
                confirmLabel="Yes, cancel it"
                description={
                  paidUp && refundable > 0
                    ? `This can't be undone, and records a full refund of ${cedis(refundable)}.`
                    : "This can't be undone."
                }
                onConfirm={() => act({ kind: "cancel", restock })}
              />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
