import type { Faq, Product } from "../data/products";

/** A product as the shop shows it (from the database). Prices are in cedis. */
export type ShopProduct = Product & {
  images: string[];
  /** Photo descriptions, in the same order as `images`. */
  alts: string[];
  category: string;
  gender: "women" | "men" | "unisex";
  description: string;
  fitNote: string;
  sizes: string[];
  sizeChart: "women" | "men" | "none";
  /** Null means "use the shop's default care". */
  care: string[] | null;
  faqs: Faq[];
  soldOut: boolean;
  seoTitle: string;
  seoDescription: string;
  /** Slugs of the collections it's in. */
  collections: string[];
};

export type ShopCollection = {
  slug: string;
  name: string;
  description: string;
  visible: boolean;
  onHome: boolean;
  productSlugs: string[];
};

/** Main photo, or the old file-name photo for items no longer in the catalogue. */
export const mainImage = (p: { slug: string; images?: string[] }) => p.images?.[0] ?? `/images/products/${p.slug}.jpg`;

export type ShopCatalog = { products: ShopProduct[]; collections: ShopCollection[] };

/**
 * Why a cart item can't be ordered now, or null if it can: the product was
 * taken off the shop, sold out, or its size was removed since it was added.
 */
export function cartItemProblem(product: ShopProduct | undefined, size: string) {
  if (!product) return "No longer available";
  if (product.soldOut) return "Sold out";
  if (!product.sizes.includes(size)) return `Size ${size} no longer available`;
  return null;
}
