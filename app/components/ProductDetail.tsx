"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useState, useSyncExternalStore } from "react";
import type { Product, ProductDetails } from "../data/products";
import { mainImage } from "../lib/catalog-types";
import type { ChartId } from "../data/size-chart";
import { FavouriteButton } from "./FavouriteButton";
import { PackageIcon, ShieldCheckIcon } from "./icons";
import { PaymentBadges } from "./PaymentBadges";
import { MAX_QTY, shop } from "./shop-store";
import { SizeChartModal } from "./SizeChartModal";
import { Price } from "./Price";


export function ProductDetail({
  product,
  details,
  images,
  pairings,
}: {
  product: Product;
  details: {
    category: ProductDetails["category"];
    sizes: string[];
    /** Not set for one-size pieces. */
    chart?: ChartId;
    soldOut?: boolean;
    demoCredit?: string;
  };
  images: string[];
  /** "Complete the look" products. */
  pairings: Product[];
}) {
  const [active, setActive] = useState(0);
  const [size, setSize] = useState(details.sizes[0]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  /** Set when the cart's limit meant fewer were added than asked for. */
  const [capped, setCapped] = useState<{ asked: number; added: number } | null>(null);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const closeSizeChart = useCallback(() => setSizeChartOpen(false), []);

  const thumbs = (
    <div className="flex gap-2 px-4 md:flex-col md:px-0">
      {images.map((src, i) => (
        <button
          key={src}
          type="button"
          aria-label={`Show photo ${i + 1}`}
          aria-pressed={i === active}
          onClick={() => setActive(i)}
          className="relative size-[72px] shrink-0 cursor-pointer overflow-hidden rounded-md md:size-20 xl:size-[84px]"
        >
          <Image src={src} alt="" fill sizes="84px" className="object-cover" />
          {i === active && (
            <span className="absolute inset-0 rounded-md ring-1 ring-black ring-inset" />
          )}
        </button>
      ))}
    </div>
  );

  return (
    <section className="page-x flex flex-col gap-8 pt-2 pb-10 md:flex-row md:gap-8 md:px-6 md:py-10 xl:gap-10 xl:p-10">
      {/* Gallery */}
      {/* Photos stay in view while the details column scrolls past them */}
      <div className="flex flex-col gap-6 md:sticky md:top-[104px] md:min-w-0 md:flex-1 md:gap-10 md:self-start">
        <div className="flex flex-col gap-2 md:flex-row-reverse">
          <div className="relative h-[506px] w-full overflow-hidden md:flex-1 md:rounded-[10px] xl:h-[600px]">
            <Image
              src={images[active]}
              alt={product.name}
              fill
              preload
              sizes="(min-width: 810px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          {images.length > 1 && thumbs}
        </div>
        {details.demoCredit && (
          <p className="px-4 text-xs text-muted md:px-0">{details.demoCredit}</p>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-col gap-8 px-4 pt-4 md:w-[45%] md:max-w-[500px] md:shrink-0 md:p-0">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-base leading-[1.6] tracking-[-0.02em] text-muted">
              {details.category}
            </p>
            <h1 className="text-[32px] leading-[1.2] font-semibold">{product.name}</h1>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex gap-5 text-2xl leading-[1.4] font-semibold">
              <span className="text-sale"><Price amount={product.price} /></span>
              {product.compareAt && (
                <s className="text-muted"><Price amount={product.compareAt} /></s>
              )}
            </div>
            <p className="text-base leading-[1.4] font-medium text-stock">In stock</p>
          </div>

          <hr className="border-surface" />

          <div className="flex flex-col gap-4">
            <SizeSelect
              options={details.sizes}
              value={size}
              onChange={setSize}
              action={
                details.chart && (
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="cursor-pointer text-sm font-medium underline underline-offset-4 transition-colors hover:text-sale"
                >
                  Find your size
                </button>
                )
              }
            />
          </div>
        </div>

        <hr className="border-surface" />

        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-2">
            <span className="text-sm leading-[1.4] uppercase">Order note</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={300}
              placeholder="Leave us a note for this item (optional)"
              className="w-full resize-none rounded-[2px] p-3 text-sm ring-[0.8px] ring-black/20 outline-none ring-inset placeholder:text-black/60 focus-visible:ring-black"
            />
          </label>

          <div className="flex gap-4">
            <div className="flex h-10 w-40 shrink-0 rounded-[2px] ring-[0.8px] ring-black ring-inset">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex size-10 cursor-pointer items-center justify-center text-black disabled:cursor-default disabled:text-muted"
              >
                <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden>
                  <path d="M1.5 8h13" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </button>
              <input
                type="number"
                min={1}
                max={MAX_QTY}
                value={qty}
                aria-label="Quantity"
                onChange={(e) =>
                  setQty(Math.min(MAX_QTY, Math.max(1, Math.floor(Number(e.target.value)) || 1)))
                }
                className="w-20 [appearance:textfield] bg-transparent text-center text-base outline-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={qty >= MAX_QTY}
                onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
                className="flex size-10 cursor-pointer items-center justify-center text-black disabled:cursor-default disabled:text-muted"
              >
                <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden>
                  <path d="M1.5 8h13M8 1.5v13" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <button
              type="button"
              onClick={(e) => {
                const trimmed = note.trim();
                const added = shop.addToCart(
                  {
                    slug: product.slug,
                    size,
                    qty,
                    ...(trimmed && { note: trimmed }),
                  },
                  e.currentTarget,
                );
                setCapped(added < qty ? { asked: qty, added } : null);
                setQty(1);
                setNote("");
              }}
              disabled={details.soldOut}
              className="h-10 flex-1 cursor-pointer rounded-[2px] bg-black text-sm leading-[1.4] font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-default disabled:bg-black/40 disabled:hover:opacity-100"
            >
              {details.soldOut ? "Sold out" : "Add to Cart"}
            </button>
            <FavouriteButton
              slug={product.slug}
              name={product.name}
              className="size-10 shrink-0 rounded-[2px] ring-[0.8px] ring-black ring-inset"
            />
          </div>

          <p role="status" className="text-sm leading-[1.4] text-sale empty:hidden">
            {capped &&
              (capped.added === 0
                ? `Your cart already has the most you can order in this size: ${MAX_QTY}.`
                : `Only ${capped.added} of ${capped.asked} added: you can order up to ${MAX_QTY} in this size.`)}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="flex items-center gap-2 text-xs leading-[1.3] font-medium">
              <ShieldCheckIcon className="size-5 shrink-0" />
              Guaranteed
              <br />
              safe checkout
            </p>
            <PaymentBadges />
          </div>
        </div>

        <DeliveryPanel />

        {pairings.length > 0 && <CompleteTheLook products={pairings} />}
      </div>

      {details.chart && (
        <SizeChartModal
          open={sizeChartOpen}
          onClose={closeSizeChart}
          chart={details.chart}
          sizes={details.sizes}
          selected={size}
          onSelect={setSize}
        />
      )}
    </section>
  );
}

// Standard delivery: 1 to 3 working days (see the shipping policy).
const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Accra" });
function addWorkingDays(from: Date, days: number) {
  const d = new Date(from);
  while (days > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) days--;
  }
  return d;
}
let arrivalCache: { day: string; text: string } | null = null;
/** "Fri 12 Dec – Tue 16 Dec", worked out in the browser (today's date isn't known when the page is built). */
function getArrival() {
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  if (arrivalCache?.day !== day) {
    arrivalCache = { day, text: `${dayFmt.format(addWorkingDays(now, 1))} – ${dayFmt.format(addWorkingDays(now, 3))}` };
  }
  return arrivalCache.text;
}
const noSubscribe = () => () => {};

function DeliveryPanel() {
  const arrival = useSyncExternalStore(noSubscribe, getArrival, () => null);
  return (
    <div className="divide-y divide-black/10 rounded-[2px] border border-black/10 text-sm leading-[1.5]">
      <div className="flex gap-3 p-4">
        <PackageIcon className="mt-0.5 size-5 shrink-0" />
        <div className="flex flex-col gap-0.5">
          <p className="font-medium">
            {arrival ? (
              <>
                Arrives <span className="whitespace-nowrap">{arrival}</span>
              </>
            ) : (
              "Arrives within 3 working days"
            )}
          </p>
          <p className="text-muted">Order before 2pm on a working day and we pack it the same day.</p>
        </div>
      </div>
      <div className="flex gap-3 p-4">
        <ReturnIcon className="mt-0.5 size-5 shrink-0" />
        <div className="flex flex-col gap-0.5">
          <p className="font-medium">Not the right fit?</p>
          <p className="text-muted">
            Send it back unworn with the tags on.{" "}
            <Link href="/returns" className="text-black underline underline-offset-4 hover:text-sale">
              Returns policy
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function ReturnIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

function CompleteTheLook({ products }: { products: Product[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-[10px] bg-surface p-4">
      <h2 className="text-base font-medium">Complete the look</h2>
      <ul className="flex flex-col divide-y divide-black/5">
        {products.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/products/${p.slug}`}
              className="group flex items-center gap-4 py-3"
            >
              <div className="relative h-[72px] w-14 shrink-0 overflow-hidden rounded-md">
                <Image
                  src={mainImage(p)}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm leading-[1.4] underline-offset-4 group-hover:underline">
                  {p.name}
                </span>
                <span className="flex gap-1.5 text-sm">
                  {p.compareAt && <s className="text-muted"><Price amount={p.compareAt} /></s>}
                  <span className="font-semibold text-sale"><Price amount={p.price} /></span>
                </span>
              </div>
              <span aria-hidden className="text-lg transition-transform group-hover:translate-x-1">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SizeSelect({
  options,
  value,
  onChange,
  action,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  /** Shown at the right of the label row, e.g. "Find your size". */
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <label htmlFor="size" className="text-sm leading-[1.4] uppercase">
          Size
        </label>
        {action}
      </div>
      <div className="relative">
        <select
          id="size"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-full cursor-pointer appearance-none rounded-[2px] bg-white pr-10 pl-3 text-sm ring-[0.8px] ring-black outline-none ring-inset focus-visible:ring-2"
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <svg
          viewBox="0 0 16 16"
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3.5 size-3 -translate-y-1/2"
        >
          <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
