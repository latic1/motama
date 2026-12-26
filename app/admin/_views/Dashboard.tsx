"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ChevronIcon, PlusIcon } from "../_components/icons";
import { OrderProgress, PaymentBadge, stageLabel } from "../_components/OrderProgress";
import { Badge, Card, PageHeader, Thumb } from "../_components/ui";
import { cedis, longDate, orderTotal, shortDate } from "../_lib/format";
import { useAdmin } from "../_lib/store";
import type { Order } from "../_lib/types";
import { useNow } from "../_lib/use-now";

const DAY = 86400000;

export function Dashboard() {
  const { orders, products, customers, settings } = useAdmin();
  const now = useNow();
  // Ghana is on GMT all year.
  const hour = new Date(now).getUTCHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const open = orders.filter((o) => !o.cancelled);
  const paid = open.filter((o) => o.payment.status !== "awaiting" && o.payment.status !== "unpaid");
  const sum = (list: Order[]) => list.reduce((n, o) => n + orderTotal(o) - o.payment.refunded, 0);
  // Today = the calendar day in Ghana (GMT all year), midnight to midnight.
  const startOfToday = Math.floor(now / DAY) * DAY;
  const today = sum(
    paid.filter((o) => {
      const t = Date.parse(o.createdAt);
      return t >= startOfToday && t < startOfToday + DAY;
    }),
  );
  const lastWeek = sum(paid.filter((o) => now - Date.parse(o.createdAt) < 7 * DAY));

  const todo = [
    {
      label: "Waiting for Mobile Money",
      hint: "Check your MoMo and mark them paid",
      count: open.filter((o) => o.payment.status === "awaiting").length,
      href: "/admin/orders?show=awaiting",
    },
    {
      label: "To confirm",
      hint: "New orders, paid",
      count: open.filter((o) => o.stage === "new" && o.payment.status === "paid").length,
      href: "/admin/orders?show=new",
    },
    {
      label: "To pack",
      hint: "Confirmed, not packed yet",
      count: open.filter((o) => o.stage === "confirmed").length,
      href: "/admin/orders?show=confirmed",
    },
    {
      label: "To ship",
      hint: "Packed, waiting for the rider or bus",
      count: open.filter((o) => o.stage === "packed").length,
      href: "/admin/orders?show=packed",
    },
  ];

  const low = products.filter(
    (p) => p.status === "live" && ((p.trackStock && p.stock <= p.lowStockAt) || (!p.trackStock && p.soldOut)),
  );
  const recent = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const usd = settings.currencies.find((c) => c.code === "USD")!;

  return (
    <>
      <PageHeader
        eyebrow={longDate(new Date(now).toISOString())}
        title={`${greeting}${settings.owner.name ? `, ${settings.owner.name.split(" ")[0]}` : ""}`}
        actions={
          <>
            <Link href="/admin/orders/new" className={buttonVariants({ variant: "outline" })}>
              <PlusIcon className="size-5" />
              Record an order
            </Link>
            <Link href="/admin/products/new" className={buttonVariants()}>
              <PlusIcon className="size-5" />
              Add product
            </Link>
          </>
        }
      />

      <div className="flex flex-col gap-4 md:gap-6">
        {/* What needs doing: the first thing on the screen */}
        <section aria-labelledby="todo" className="flex flex-col gap-3">
          <h2 id="todo" className="text-[17px] font-semibold">
            To do today
          </h2>
          <ul className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            {todo.map((t) => (
              <li key={t.label}>
                <Link
                  href={t.href}
                  className={`flex h-full flex-col gap-1 rounded-md border p-3.5 transition-colors md:p-4 ${
                    t.count > 0 ? "border-black bg-white hover:bg-black/[0.03]" : "border-border bg-white/60 text-muted-foreground"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-[32px] leading-none font-semibold tabular-nums">{t.count}</span>
                    {t.count > 0 && <span className="size-2 rounded-full bg-ribbon ring-1 ring-black/20" aria-hidden />}
                  </span>
                  <span className="text-[15px] font-medium text-black">{t.label}</span>
                  <span className="text-[13px] leading-snug text-muted-foreground">{t.hint}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-4 md:gap-6 lg:grid-cols-[1fr_340px]">
          <Card
            title="Latest orders"
            aside={
              <Link href="/admin/orders" className="text-sm font-medium underline underline-offset-4">
                All orders
              </Link>
            }
          >
            <ul className="-my-2 divide-y">
              {recent.map((o) => (
                <OrderLine key={o.id} o={o} name={customers.find((c) => c.id === o.customerId)?.name ?? ""} />
              ))}
            </ul>
          </Card>

          <div className="flex flex-col gap-4 md:gap-6">
            <Card title="Sales">
              <dl className="grid grid-cols-2 gap-4">
                {[
                  ["Today", today],
                  ["Last 7 days", lastWeek],
                ].map(([label, amount]) => (
                  <div key={label} className="flex flex-col gap-1">
                    <dt className="text-[13px] text-muted-foreground">{label}</dt>
                    <dd className="text-[22px] leading-tight font-semibold tabular-nums">{cedis(amount as number)}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-[13px] text-muted-foreground">
                Paid orders, after refunds. Today&apos;s rate: US$1 = {cedis(usd.override ?? usd.rate)}.
              </p>
            </Card>

            <Card
              title="Running low"
              aside={
                <Link href="/admin/products?stock=low" className="text-sm font-medium underline underline-offset-4">
                  See all
                </Link>
              }
            >
              {low.length === 0 ? (
                <p className="text-[15px] text-muted-foreground">Everything that&apos;s on sale has stock.</p>
              ) : (
                <ul className="-my-1 flex flex-col">
                  {low.slice(0, 5).map((p) => (
                    <li key={p.id}>
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 py-1.5 hover:underline">
                        <Thumb src={p.photos[0]?.src} size={36} />
                        <span className="min-w-0 flex-1 truncate text-[15px]">{p.name}</span>
                        {p.trackStock && p.stock > 0 ? (
                          <Badge tone="action">{p.stock} left</Badge>
                        ) : (
                          <Badge tone="bad">Sold out</Badge>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Shop at a glance">
              <dl className="grid grid-cols-3 gap-3 text-center">
                {[
                  ["Live products", products.filter((p) => p.status === "live").length],
                  ["Customers", customers.length],
                  ["Get promos", customers.filter((c) => c.promoOptIn.on).length],
                ].map(([label, n]) => (
                  <div key={label} className="flex flex-col gap-0.5">
                    <dd className="text-[22px] font-semibold tabular-nums">{n}</dd>
                    <dt className="text-[12px] leading-tight text-muted-foreground">{label}</dt>
                  </div>
                ))}
              </dl>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}

export function OrderLine({ o, name }: { o: Order; name: string }) {
  return (
    <li>
      <Link href={`/admin/orders/${o.id}`} className="group flex items-center gap-3 py-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold tabular-nums">#{o.number}</span>
            <span className="truncate text-[15px] group-hover:underline">{name}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <OrderProgress o={o} />
            <span className="text-[13px] text-muted-foreground">{stageLabel(o)}</span>
            {o.payment.status !== "paid" && <PaymentBadge status={o.payment.status} />}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[15px] font-medium tabular-nums">{cedis(orderTotal(o))}</span>
          <span className="text-[13px] text-muted-foreground">{shortDate(o.createdAt)}</span>
        </div>
        <ChevronIcon className="size-4 text-muted-foreground/60" />
      </Link>
    </li>
  );
}
