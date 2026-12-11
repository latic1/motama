import Image from "next/image";
import Link from "next/link";
import type { CustomerOrder, OrderStatus } from "../../lib/account-types";
import { orderLines } from "../../lib/account-types";
import { Price } from "../Price";

const statusStyle: Record<OrderStatus, string> = {
  "Awaiting payment": "bg-ribbon/40 text-black",
  Processing: "bg-surface text-black",
  Shipped: "bg-[#dbeafe] text-[#1e3a8a]",
  Delivered: "bg-[#dcfce7] text-stock",
  Cancelled: "bg-sale/10 text-sale",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle[status]}`}>{status}</span>;
}

/** A product photo as it was when ordered, or a blank tile. */
function Photo({ src, sizes }: { src: string; sizes: string }) {
  return src ? (
    <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
  ) : (
    <div className="size-full bg-surface" />
  );
}

/** Small product photos for an order's items. */
export function OrderThumbs({ order }: { order: CustomerOrder }) {
  return (
    <div className="flex -space-x-3">
      {order.items.slice(0, 4).map((item, i) => (
        // An order can hold the same product and size twice (different notes).
        <div key={i} className="relative h-14 w-11 overflow-hidden rounded-md ring-2 ring-white">
          <Photo src={item.photo} sizes="44px" />
        </div>
      ))}
    </div>
  );
}

export function OrderLines({ order }: { order: CustomerOrder }) {
  const charges: [string, number][] = [
    ...(order.discount ? [["Discount", -order.discount] as [string, number]] : []),
    ["Delivery", order.delivery],
    ...(order.duties ? [["Import duties", order.duties] as [string, number]] : []),
  ];
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-surface">
        {order.items.map((item, i) => (
          <li key={i} className="flex items-center gap-4 py-3">
            <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md">
              <Photo src={item.photo} sizes="64px" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
              {item.slug ? (
                <Link href={`/products/${item.slug}`} className="font-medium underline-offset-4 hover:underline">
                  {item.name}
                </Link>
              ) : (
                <span className="font-medium">{item.name}</span>
              )}
              <span className="text-muted">
                Size {item.size} · Qty {item.qty}
              </span>
              {item.note && <span className="text-xs text-muted italic">Note: {item.note}</span>}
            </div>
            <span className="text-sm font-medium">
              <Price amount={item.price} qty={item.qty} />
            </span>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-1.5 border-t border-surface pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd>
            <Price items={orderLines(order, false)} />
          </dd>
        </div>
        {charges.map(([label, amount]) => (
          <div key={label} className="flex justify-between">
            <dt className="text-muted">{label}</dt>
            <dd>
              {amount === 0 ? "Free" : amount < 0 ? <>−<Price amount={-amount} /></> : <Price amount={amount} />}
            </dd>
          </div>
        ))}
        <div className="flex justify-between text-base font-semibold">
          <dt>Total</dt>
          <dd>
            <Price items={orderLines(order)} />
          </dd>
        </div>
      </dl>
    </div>
  );
}
