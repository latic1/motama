"use client";

import Link from "next/link";
import { HeartOutlineIcon } from "./icons";
import { ProductGrid } from "./sections";
import { useShop } from "./shop-store";
import { useShopCatalog } from "./ShopCatalog";

export function FavouritesList() {
  return (
    <>
      <section className="gutter w-full pt-12 md:pt-16">
        <h1 className="text-center text-[40px] leading-[1.1] tracking-[-0.03em] md:text-[52px]">
          Your favourites
        </h1>
      </section>
      <FavouritesContent />
    </>
  );
}

function FavouritesContent() {
  const { favourites } = useShop();
  const { products: all } = useShopCatalog();
  const products = all.filter((p) => favourites.includes(p.slug));

  if (products.length === 0) {
    return (
      <div className="gutter flex w-full flex-col items-center pt-20 pb-24 text-center md:pt-32">
        <HeartOutlineIcon className="size-12 text-black/15" />
        <h2 className="mt-10 text-[28px] leading-[1.2] tracking-[-0.02em] md:text-[32px]">
          Your favourites list is empty.
        </h2>
        <p className="mt-6 max-w-[600px] text-base leading-[1.8] text-black/70">
          You don’t have any products in your favourites yet. Tap the heart on any
          product to save it here — you’ll find plenty to love on our shop page.
        </p>
        <Link
          href="/all-products"
          className="mt-6 border border-black/10 px-9 py-4 text-base leading-none transition-colors duration-200 hover:border-black hover:bg-black hover:text-white"
        >
          Return to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-10 pt-6 pb-12">
      <p className="text-base text-muted">
        {products.length} saved {products.length === 1 ? "item" : "items"}
      </p>
      <ProductGrid products={products} />
    </div>
  );
}
