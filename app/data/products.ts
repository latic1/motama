import { demoDetails, demoProducts } from "./demo-kilentar"; // DEMO (Kilentar)

export type Product = {
  slug: string;
  name: string;
  price: number;
  /** Original price, shown struck through when the item is on sale. */
  compareAt?: number;
  /** Own photos (main first). Without it, photos come from /images/products. */
  images?: string[];
};

const catalog = {
  "young-woman-colorful-jacket": {
    name: "A Young Woman in Colorful Jacket",
    price: 108,
  },
  "young-man-vibrant-jacket": {
    name: "Young Man in Vibrant Jacket",
    price: 108,
    compareAt: 147,
  },
  "woman-orange-sunglasses": {
    name: "Fashionable Woman with Orange Sunglasses",
    price: 108,
    compareAt: 147,
  },
  "stretch-tee-milk": {
    name: "Stretch Tee in Milk",
    price: 98,
    compareAt: 137,
  },
  "model-floral-shirt": {
    name: "Stylish Model in Floral Shirt",
    price: 208,
    compareAt: 247,
  },
  "woman-retro-contemporary": {
    name: "Stylish Woman in Retro-Contemporary Fashion",
    price: 148,
  },
  "light-green-activewear": {
    name: "Close-up of Person in Light Green Activewear",
    price: 948,
  },
  "pink-suit-men": { name: "Monochromatic Pink Suit for Men", price: 788 },
  "futuristic-hooded-jacket": { name: "Futuristic Hooded Jacket", price: 678 },
  "woman-fashionable-attire": {
    name: "Woman in Fashionable Attire",
    price: 78,
  },
  "serene-cream": { name: "Serene Contemplation in Cream", price: 98 },
  "young-man-streetwear": {
    name: "Confident Young Man with Fashionable Streetwear",
    price: 78,
    compareAt: 117,
  },
  "young-man-casual": {
    name: "Young Man in Casual Attire",
    price: 108,
    compareAt: 147,
  },
  "woman-silk-bra": { name: "Close-up of Woman in Silk Bra", price: 348 },
  "vibrant-sweater-portrait": {
    name: "Contemplative Portrait with Vibrant Sweater",
    price: 288,
    compareAt: 327,
  },
  "young-woman-colorful-sweater": {
    name: "Young Woman in Colorful Sweater",
    price: 208,
    compareAt: 247,
  },
  "smiling-woman-hoodie": {
    name: "Smiling Woman in Hoodie",
    price: 148,
    compareAt: 187,
  },
  "man-white-tshirt": {
    name: "Back View of Man in White T-Shirt",
    price: 148,
    compareAt: 187,
  },
  "woman-pink-sportswear": {
    name: "Tranquil Woman in Pink Sportswear",
    price: 188,
  },
  "woman-athletic-wear": { name: "Serene Woman in Athletic Wear", price: 288 },
  "woman-sophisticated-outfit": {
    name: "Young Woman in Sophisticated Outfit",
    price: 79,
  },
  "minimalist-fashion-models": {
    name: "Minimalist Fashion Models",
    price: 108,
  },
  "young-woman-colorful-jacket-portrait": {
    name: "Portrait of a Young Woman with a Colorful Jacket",
    price: 358,
  },
  "woman-beige-suit": {
    name: "Elegant Woman in Beige Suit",
    price: 138,
    compareAt: 177,
  },
  "minimalist-fashion-outfit": {
    name: "Minimalist Fashion Outfit",
    price: 518,
  },
} satisfies Record<string, Omit<Product, "slug">>;

type Slug = keyof typeof catalog;

// SAMPLE prices: the template's catalogue is priced in US dollars and the
// Kilentar demo in pounds. Prices are kept in Ghana cedis (shown in other
// currencies by lib/currency), so convert them once here, rounded to GH₵10.
// Real products get their cedi prices from the admin.
const inCedis = (rate: number) => (p: Omit<Product, "slug"> & { slug: string }): Product => ({
  ...p,
  price: Math.round((p.price * rate) / 10) * 10,
  compareAt: p.compareAt && Math.round((p.compareAt * rate) / 10) * 10,
});

const pick = (slugs: Slug[]): Product[] =>
  slugs.map((slug) => inCedis(15)({ slug, ...catalog[slug] }));

export const allProducts = [
  ...demoProducts.map(inCedis(19.6)), // DEMO (Kilentar)
  ...pick([
    "young-woman-colorful-jacket",
    "young-man-vibrant-jacket",
    "woman-orange-sunglasses",
    "stretch-tee-milk",
    "model-floral-shirt",
    "woman-retro-contemporary",
    "light-green-activewear",
    "pink-suit-men",
    "futuristic-hooded-jacket",
    "woman-fashionable-attire",
    "serene-cream",
    "young-man-streetwear",
    "young-man-casual",
    "woman-silk-bra",
    "vibrant-sweater-portrait",
    "young-woman-colorful-sweater",
    "smiling-woman-hoodie",
    "man-white-tshirt",
    "woman-pink-sportswear",
    "woman-athletic-wear",
    "woman-beige-suit",
    "minimalist-fashion-outfit",
    "young-woman-colorful-jacket-portrait",
    "minimalist-fashion-models",
    "woman-sophisticated-outfit",
  ]),
];

/** "Maybe you like" on product pages; the first 8 are shown below desktop width. */
export const recommendedProducts = pick([
  "woman-fashionable-attire",
  "young-man-streetwear",
  "stretch-tee-milk",
  "serene-cream",
  "young-woman-colorful-jacket",
  "young-man-vibrant-jacket",
  "woman-orange-sunglasses",
  "young-man-casual",
  "minimalist-fashion-models",
  "woman-beige-suit",
  "woman-retro-contemporary",
  "smiling-woman-hoodie",
  "man-white-tshirt",
  "woman-pink-sportswear",
  "model-floral-shirt",
  "young-woman-colorful-sweater",
  "vibrant-sweater-portrait",
  "woman-athletic-wear",
  "woman-silk-bra",
  "young-woman-colorful-jacket-portrait",
  "minimalist-fashion-outfit",
  "futuristic-hooded-jacket",
  "pink-suit-men",
  "light-green-activewear",
]);

/** Main photo for a product. */
export const productImage = (slug: string) =>
  getProduct(slug)?.images?.[0] ?? `/images/products/${slug}.jpg`;

export const getProduct = (slug: string): Product | undefined =>
  allProducts.find((p) => p.slug === slug);

export type ProductDetails = {
  category: string;
  /** Extra gallery photos in /images/products/gallery, after the main photo. */
  galleryCount: number;
  /** Only set if this piece doesn't come in the usual range (women UK 6–18, men UK 36–46). */
  sizes?: string[];
  description: string;
  /** Model fit note, shown in italics after the description. */
  fitNote?: string;
  alsoAvailable?: { label: string; href: string };
  /** Small credit shown under the photos (used for demo items). */
  demoCredit?: string;
  /** Care instructions; products without them get `defaultCare`. */
  care?: string[];
  /** "Before you order" questions; shown before the shared ones. */
  faqs?: Faq[];
  /** Hand-picked items shown under Add to Cart. */
  completeTheLook?: Slug[];
};

export type Faq = { q: string; a: string };

// Full product-page content. Products without an entry get a simpler page
// (main photo, default sizes, no description).
export const productDetails: Partial<Record<Slug, ProductDetails>> = {
  "smiling-woman-hoodie": {
    category: "Women's button-ups",
    galleryCount: 3,
    description:
      "A bold tuxedo shirt in tonal color blocking. Slick tailoring with a mitered collar gives us a powerful sense of style. Color Navy/Black. 100% Cotton. Made in Italy.",
    fitNote: "Addis is 6’2”, Chest 38.5”, Waist 31”, Inseam 32”.",
    care: [
      "Machine wash cold on a gentle cycle, inside out.",
      "Wash with similar colours; do not bleach.",
      "Hang to dry and iron on a low heat.",
    ],
    faqs: [
      {
        q: "Does it fit true to size?",
        a: "Yes. It has a tailored fit through the body. If you're between sizes, size up for a relaxed look, or check the size chart.",
      },
    ],
    completeTheLook: ["stretch-tee-milk", "serene-cream", "woman-beige-suit"],
  },
  "woman-fashionable-attire": {
    category: "Women's t-shirts",
    galleryCount: 3,
    description:
      "A long sleeved tissue tee featuring the number 13 at front chest area while the back bears a smart hashtag of the company's namesake. This tee from BLK OPM has unfinished edges. Color Mood Indigo. 100% Cotton.",
    fitNote: "Matt is 6’2”, Chest 38”, Waist 31”, Inseam 34.5”.",
    care: [
      "Machine wash cold with similar colours.",
      "The unfinished edges are part of the design: avoid tumble drying to keep them neat.",
      "Lay flat to dry.",
    ],
    faqs: [
      {
        q: "Does it fit true to size?",
        a: "Yes. It has a relaxed fit, so choose your usual UK size.",
      },
      {
        q: "Will the unfinished edges fray?",
        a: "They soften slightly after the first few washes, which is intended. Washing cold and air drying keeps them looking their best.",
      },
    ],
    completeTheLook: ["woman-orange-sunglasses", "young-woman-colorful-jacket"],
  },
};

export const getDetails = (slug: string): ProductDetails | undefined =>
  productDetails[slug as Slug] ?? demoDetails[slug]; // DEMO (Kilentar)

/** All photos for a product: its own list, or the main photo plus gallery files. */
export function productPhotos(slug: string): string[] {
  const own = getProduct(slug)?.images;
  if (own?.length) return own;
  return [
    `/images/products/${slug}.jpg`,
    ...Array.from(
      { length: getDetails(slug)?.galleryCount ?? 0 },
      (_, i) => `/images/products/gallery/${slug}-${i + 2}.jpg`,
    ),
  ];
}

export const defaultSizes = [
  "UK 6",
  "UK 8",
  "UK 10",
  "UK 12",
  "UK 14",
  "UK 16",
  "UK 18",
];

// Men's pieces come in chest sizes (see menSizeChart in size-chart.ts).
export const defaultMenSizes = ["UK 36", "UK 38", "UK 40", "UK 42", "UK 44", "UK 46"];

const menSlugs = new Set<string>([
  "minimalist-fashion-outfit",
  "man-white-tshirt",
  "young-man-casual",
  "young-man-streetwear",
  "pink-suit-men",
  "model-floral-shirt",
  "young-man-vibrant-jacket",
]);

/** Which size chart a product uses. */
export const chartFor = (slug: string): "women" | "men" => (menSlugs.has(slug) ? "men" : "women");

/** The sizes a product comes in: its own list, or the usual range for its chart. */
export const sizesFor = (slug: string) =>
  getDetails(slug)?.sizes ?? (chartFor(slug) === "men" ? defaultMenSizes : defaultSizes);

export const defaultCare = [
  "Machine wash cold on a gentle cycle with similar colours.",
  "Do not bleach or tumble dry.",
  "Iron on a low heat if needed.",
];

// Shown on every product, after any product-specific questions.
export const sharedFaqs: Faq[] = [
  {
    q: "When will my order arrive?",
    a: "Orders placed before 2pm on a working day ship the same day and arrive within 3 working days.",
  },
  {
    q: "Can I return it if it doesn't fit?",
    a: "Yes. You have 60 days to return unworn items with their tags attached, and returns are free for Mottama Members.",
  },
  {
    q: "I'm between two sizes. Which should I choose?",
    a: "Check the size chart for your measurements. If you're still between sizes, we can make the piece to your exact measurements; see Made to measure on the size chart page.",
  },
];

/** Picks for "Complete the look": hand-picked, or two other items as a fallback. */
export function getCompleteTheLook(slug: string): Product[] {
  const picks = productDetails[slug as Slug]?.completeTheLook;
  if (picks) return pick(picks);
  return recommendedProducts.filter((p) => p.slug !== slug).slice(0, 2);
}

export const homeProducts = [
  ...demoProducts.map(inCedis(19.6)), // DEMO (Kilentar)
  ...pick([
    "young-woman-colorful-jacket",
    "young-man-vibrant-jacket",
    "woman-orange-sunglasses",
    "stretch-tee-milk",
    "model-floral-shirt",
    "woman-retro-contemporary",
    "light-green-activewear",
    "pink-suit-men",
    "futuristic-hooded-jacket",
    "woman-fashionable-attire",
    "serene-cream",
    "young-man-streetwear",
    "young-man-casual",
    "woman-silk-bra",
    "vibrant-sweater-portrait",
    "young-woman-colorful-sweater",
    "smiling-woman-hoodie",
    "man-white-tshirt",
    "woman-pink-sportswear",
    "woman-athletic-wear",
  ]),
];

export const womenProducts = [
  ...demoProducts.map(inCedis(19.6)), // DEMO (Kilentar)
  ...pick([
    "woman-sophisticated-outfit",
    "minimalist-fashion-models",
    "young-woman-colorful-jacket-portrait",
    "woman-beige-suit",
    "woman-athletic-wear",
    "woman-pink-sportswear",
    "smiling-woman-hoodie",
    "young-woman-colorful-sweater",
    "vibrant-sweater-portrait",
    "woman-silk-bra",
    "serene-cream",
    "woman-fashionable-attire",
    "futuristic-hooded-jacket",
    "light-green-activewear",
    "woman-retro-contemporary",
    "stretch-tee-milk",
    "woman-orange-sunglasses",
    "young-woman-colorful-jacket",
  ]),
];

export const menProducts = pick([...menSlugs] as Slug[]);
