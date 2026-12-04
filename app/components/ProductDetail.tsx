"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { productImage, type Product, type ProductDetails } from "../data/products";
import { FavouriteButton } from "./FavouriteButton";
import { CalendarIcon, PackageIcon, ShieldCheckIcon } from "./icons";
import { PaymentBadges } from "./PaymentBadges";
import { MAX_QTY, shop } from "./shop-store";
import { SizeChartModal } from "./SizeChartModal";
import { formatPrice } from "../lib/format";

const price = formatPrice;

export function ProductDetail({
  product,
  details,
  images,
  pairings,
}: {
  product: Product;
  details: { category: ProductDetails["category"]; sizes: string[]; demoCredit?: string };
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
      <div className="flex flex-col gap-6 md:min-w-0 md:flex-1 md:gap-10">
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
              <span className="text-sale">{price(product.price)}</span>
              {product.compareAt && (
                <s className="text-muted">{price(product.compareAt)}</s>
              )}
            </div>
            <p className="text-base leading-[1.4] font-medium text-stock">In stock</p>
          </div>

          <hr className="border-surface" />

          <div className="flex flex-col gap-4">
            <OptionGroup
              label="Size"
              options={details.sizes}
              value={size}
              onChange={setSize}
              action={
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="cursor-pointer text-sm font-medium underline underline-offset-4 transition-colors hover:text-sale"
                >
                  Find your size
                </button>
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
              className="h-10 flex-1 cursor-pointer rounded-[2px] bg-black text-sm leading-[1.4] font-medium text-white transition-opacity hover:opacity-85"
            >
              Add to Cart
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

        <hr className="border-surface" />

        <div className="flex flex-col gap-3 text-sm leading-[1.6] text-stock">
          <p className="flex items-center gap-2.5">
            <PackageIcon className="size-6 shrink-0" />
            Estimated Delivery: Within 3 days
          </p>
          <p className="flex items-center gap-2.5">
            <CalendarIcon className="size-6 shrink-0" />
            Delivery date: January 7-11
          </p>
        </div>

        {pairings.length > 0 && <CompleteTheLook products={pairings} />}
      </div>

      <SizeChartModal open={sizeChartOpen} onClose={closeSizeChart} />
    </section>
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
                  src={productImage(p.slug)}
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
                  {p.compareAt && <s className="text-muted">{price(p.compareAt)}</s>}
                  <span className="font-semibold text-sale">{price(p.price)}</span>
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

function OptionGroup({
  label,
  options,
  value,
  onChange,
  action,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  /** Shown at the right of the label row, e.g. "Find your size". */
  action?: React.ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2.5">
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-sm leading-[1.4] uppercase">{label}</p>
        {action}
      </div>
      <div className="flex flex-wrap gap-2.5">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={o === value}
            onClick={() => onChange(o)}
            className={`h-[33px] cursor-pointer rounded-[2px] px-4 text-sm leading-[1.2] ring-[0.8px] ring-black transition-colors ring-inset ${
              o === value ? "bg-black text-white" : "bg-white text-black hover:bg-surface"
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
