import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Product } from "../data/products";
import { mainImage } from "../lib/catalog-types";
import { FavouriteButton } from "./FavouriteButton";
import {
  HeadsetIcon,
  MoneyIcon,
  PackageIcon,
  ShieldCheckIcon,
} from "./icons";
import { Price } from "./Price";

export function Hero() {
  return (
    <section className="flex w-full justify-center">
      <div className="relative h-[400px] w-full max-w-[1360px] overflow-hidden rounded-[2px] md:h-[600px]">
        <Image
          src="/images/hero-striped-woven.webp"
          alt="Three women in striped handwoven outfits standing on rocks in a desert at sunset"
          fill
          preload
          sizes="(min-width: 1440px) 1360px, 100vw"
          className="object-cover object-[65%_0%] md:object-[50%_0%]"
        />
      </div>
    </section>
  );
}

export function SectionTitle({
  title,
  aside,
}: {
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="gutter w-full pt-12 pb-6">
      <div className="page-x flex items-center justify-between">
        <h2 className="text-[32px] leading-[1.2] font-semibold">{title}</h2>
        {aside && (
          <div className="text-base leading-[1.6] tracking-[-0.02em] text-muted">
            {aside}
          </div>
        )}
      </div>
    </div>
  );
}

/** Black title band under the header, used on pages without products. */
export function PageBanner({ title }: { title: string }) {
  return (
    <div className="gutter w-full bg-black py-6 md:py-7">
      <h1 className="page-x text-[26px] leading-[1.2] font-semibold tracking-[-0.01em] text-white uppercase md:text-[32px]">
        {title}
      </h1>
    </div>
  );
}

export function Breadcrumb({
  current,
  trail = [],
  className = "",
}: {
  current: string;
  /** Links between Home and the current page. */
  trail?: { label: string; href: string }[];
  className?: string;
}) {
  const links = [{ label: "Home", href: "/" }, ...trail];
  return (
    <nav aria-label="Breadcrumb" className={`gutter w-full ${className}`}>
      <ol className="page-x flex items-center gap-2 text-sm leading-[1.6]">
        {links.map((l) => (
          <li key={l.href} className="flex items-center gap-2">
            <Link href={l.href} className="text-muted">
              {l.label}
            </Link>
            <span aria-hidden className="text-muted">
              /
            </span>
          </li>
        ))}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}


/** Card widths in the plain product grid: 4 across from 1440px, 3 from 810px, 1 below. */
const GRID_SIZES = "(min-width: 1440px) 334px, (min-width: 810px) 33vw, 100vw";

export function ProductCard({
  product,
  className = "flex",
  sizes = GRID_SIZES,
}: {
  product: Product;
  className?: string;
  /** How wide the photo shows, so the browser downloads the right size. */
  sizes?: string;
}) {
  return (
    <div className={`group relative flex-col self-start ${className}`}>
      <Link
        href={`/products/${product.slug}`}
        className="flex flex-col gap-2.5 pb-10"
      >
        <div className="relative aspect-[334/415] w-full overflow-hidden rounded-[10px] bg-surface">
          <Image
            src={mainImage(product)}
            alt={product.name}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </div>
        <p className="text-base leading-[1.6] tracking-[-0.02em] underline-offset-4 group-hover:underline">
          {product.name}
        </p>
        <div className="flex gap-1 text-base leading-[1.4]">
          {product.compareAt && (
            <s className="text-muted"><Price amount={product.compareAt} /></s>
          )}
          <span className="font-semibold text-sale"><Price amount={product.price} /></span>
        </div>
      </Link>
      <FavouriteButton
        slug={product.slug}
        name={product.name}
        className="absolute top-2 right-2 size-9 rounded-full bg-white/90"
        iconClassName="size-[18px]"
      />
    </div>
  );
}

export function ProductGrid({
  products,
  limitBelowDesktop,
}: {
  products: Product[];
  /** Show only this many products below the 1440px breakpoint. */
  limitBelowDesktop?: number;
}) {
  return (
    <div className="gutter w-full">
      <div className="page-x grid grid-cols-1 gap-2 md:grid-cols-3 xl:grid-cols-4">
        {products.map((p, i) => (
          <ProductCard
            key={p.slug}
            product={p}
            className={
              limitBelowDesktop !== undefined && i >= limitBelowDesktop
                ? "hidden xl:flex"
                : "flex"
            }
          />
        ))}
      </div>
    </div>
  );
}

export function NewCollection() {
  return (
    <section className="flex w-full flex-col">
      <SectionTitle title="New collection" aside="SOON" />
      {/* Two across on phones, so the four photos don't make a 2,000px scroll */}
      <div className="grid grid-cols-2 md:flex md:flex-row">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="relative h-[280px] w-full md:h-[600px] md:flex-1">
            <Image
              src={`/images/collection/${n}.jpg`}
              alt=""
              fill
              sizes="(min-width: 810px) 25vw, 50vw"
              className="object-cover object-bottom"
            />
          </div>
        ))}
      </div>
    </section>
  );
}

const perks = [
  {
    icon: PackageIcon,
    title: "Ship It Free",
    body: "Free delivery on all qualifying orders, straight to your door.",
  },
  {
    icon: MoneyIcon,
    title: "Money-Back Guarantee",
    body: "Return your item for a full refund if it doesn’t meet your expectations.",
  },
  {
    icon: HeadsetIcon,
    title: "24/7 Customer Support",
    body: "Our team is available 24/7 to address your inquiries.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Safe Checkout",
    body: "Your payment details are always protected with advanced security.",
  },
];

export function ShippingCards() {
  return (
    <section className="gutter w-full py-12">
      <div className="page-x grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4 xl:grid-rows-[repeat(2,min-content)]">
        {perks.map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex flex-col gap-2.5 rounded-[2px] p-2">
            <div className="flex size-10 items-center justify-center rounded-[2px] bg-surface p-2">
              <Icon className="size-6" />
            </div>
            <p className="text-xl leading-[1.4]">{title}</p>
            <p className="text-sm leading-[1.6]">{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
