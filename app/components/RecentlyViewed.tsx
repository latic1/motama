"use client";

import { useEffect } from "react";
import type { ShopProduct as Product } from "../lib/catalog-types";
import { useShopCatalog } from "./ShopCatalog";
import { ProductGrid, SectionTitle } from "./sections";
import { shop, useShop } from "./shop-store";

/** Records a product view and lists the shopper's other recent views. */
export function RecentlyViewed({ currentSlug }: { currentSlug: string }) {
  const { recentlyViewed } = useShop();
  const { getProduct } = useShopCatalog();

  useEffect(() => {
    shop.viewed(currentSlug);
  }, [currentSlug]);

  const products = recentlyViewed
    .filter((slug) => slug !== currentSlug)
    .map((slug) => getProduct(slug))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  if (products.length === 0) return null;

  return (
    <section className="flex w-full flex-col gap-3">
      <SectionTitle title="You had your eyes on…" />
      <ProductGrid products={products} limitBelowDesktop={3} />
    </section>
  );
}
