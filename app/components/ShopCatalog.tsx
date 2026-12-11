"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { mainImage, type ShopCatalog, type ShopProduct } from "../lib/catalog-types";

// The shop's live products, handed to browser components (cart, checkout,
// search, favourites, recently viewed) by the root layout.

const Context = createContext<ShopCatalog>({ products: [], collections: [] });

export function ShopCatalogProvider({ catalog, children }: { catalog: ShopCatalog; children: ReactNode }) {
  return <Context value={catalog}>{children}</Context>;
}

export function useShopCatalog() {
  const catalog = useContext(Context);
  return useMemo(() => {
    const bySlug = new Map<string, ShopProduct>(catalog.products.map((p) => [p.slug, p]));
    const getProduct = (slug: string) => bySlug.get(slug);
    return {
      ...catalog,
      getProduct,
      /** Main photo, or undefined for a product no longer on the shop (show a blank tile). */
      productImage: (slug: string) => {
        const p = getProduct(slug);
        return p ? mainImage(p) : undefined;
      },
    };
  }, [catalog]);
}
