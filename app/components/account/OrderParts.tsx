"use client";

import Image from "next/image";
import Link from "next/link";
import { useShopCatalog } from "../ShopCatalog";

/** A product photo, or a blank tile for products no longer on the shop. */
function Photo({ src, sizes }: { src: string | undefined; sizes: string }) {
  return src ? <Image src={src} alt="" fill sizes={sizes} className="object-cover" /> : <div className="size-full bg-surface" />;
}
import { orderLines, type Order, type OrderStatus } from "./account-store";
import { Price } from "../Price";

const statusStyle: Record<OrderStatus, string> = {
  Processing: "bg-ribbon/40 text-black",
  Shipped: "bg-[#dbeafe] text-[#1e3a8a]",
  Delivered: "bg-[#dcfce7] text-stock",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle[status]}`}>
      {status}
    </span>
  );
}

export function SampleBadge() {
  return (
    <span className="rounded-full bg-surface px-2.5 py-1 text-xs text-muted">Sample</span>
  );
}

/** Small product photos for an order's items. */
export function OrderThumbs({ order }: { order: Order }) {
  const { productImage } = useShopCatalog();
  return (
    <div className="flex -space-x-3">
      {order.items.slice(0, 4).map((item, i) => (
        <div
          // An order can hold the same product and size twice (different notes).
          key={i}
          className="relative h-14 w-11 overflow-hidden rounded-md ring-2 ring-white"
        >
          <Photo src={productImage(item.slug)} sizes="44px" />
        </div>
      ))}
    </div>
  );
}

export function OrderLines({ order }: { order: Order }) {
  const { getProduct, productImage } = useShopCatalog();
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-surface">
        {order.items.map((item, i) => {
          const product = getProduct(item.slug);
          return (
            <li key={i} className="flex items-center gap-4 py-3">
              <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md">
                <Photo src={productImage(item.slug)} sizes="64px" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                <Link href={`/products/${item.slug}`} className="font-medium underline-offset-4 hover:underline">
                  {product?.name ?? item.slug}
                </Link>
                <span className="text-muted">
                  Size {item.size} · Qty {item.qty}
                </span>
                {item.note && <span className="text-xs text-muted italic">Note: {item.note}</span>}
              </div>
              <span className="text-sm font-medium"><Price amount={item.price} qty={item.qty} /></span>
            </li>
          );
        })}
      </ul>
      <dl className="flex flex-col gap-1.5 border-t border-surface pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd><Price items={orderLines(order, false)} /></dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Shipping</dt>
          <dd>{order.shipping === 0 ? "Free" : <Price amount={order.shipping} />}</dd>
        </div>
        <div className="flex justify-between text-base font-semibold">
          <dt>Total</dt>
          <dd><Price items={orderLines(order)} /></dd>
        </div>
      </dl>
    </div>
  );
}
