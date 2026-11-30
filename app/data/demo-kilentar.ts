// DEMO ONLY (Kilentar): pieces and photos from KÍLÉNTÁR (https://kilentar.com),
// used for a private demo on this computer. Remove before going live; see
// public/images/demo-kilentar/README.txt. Prices are their GBP prices
// converted roughly to USD.
import type { Product, ProductDetails } from "./products";

const photos = (slug: string, count: number) =>
  Array.from({ length: count }, (_, i) => `/images/demo-kilentar/${slug}-${i + 1}.jpg`);

export const demoProducts: Product[] = [
  { slug: "kilentar-ano-top-yellow", name: "Ano Woven Cropped Top", price: 340, images: photos("kilentar-ano-top-yellow", 4) },
  { slug: "kilentar-minata-dress", name: "Minata Striped Midi Dress", price: 545, images: photos("kilentar-minata-dress", 4) },
  { slug: "kilentar-ise-dress", name: "Ise Striped Strapless Mini Dress", price: 610, images: photos("kilentar-ise-dress", 4) },
  { slug: "kilentar-aya-pants", name: "Aya Striped Wide Leg Pants", price: 270, images: photos("kilentar-aya-pants", 3) },
  { slug: "kilentar-ano-top-brown", name: "Brown Ano Woven Cropped Top", price: 340, images: photos("kilentar-ano-top-brown", 4) },
  { slug: "kilentar-ajoyo-dress", name: "Ajoyo Patchwork Maxi Dress", price: 1085, images: photos("kilentar-ajoyo-dress", 4) },
];

const credit = "Demo item. Photos and product © KÍLÉNTÁR";

export const demoDetails: Record<string, ProductDetails> = {
  "kilentar-ano-top-yellow": {
    category: "Women's tops",
    galleryCount: 0,
    description:
      "A structured cropped top in handwoven cotton, finished with a signature gold detailing button closure. Cut in a vibrant yellow, the Ano Top balances structure with clean lines; a tailored, cropped silhouette with a clean neckline that defines the waist and pairs effortlessly with high-waisted pieces.",
    demoCredit: credit,
  },
  "kilentar-ano-top-brown": {
    category: "Women's tops",
    galleryCount: 0,
    description:
      "A structured cropped top in handwoven cotton, finished with a signature gold detailing button closure. Cut in a rich brown, the Ano Top balances structure with clean lines; a tailored, cropped silhouette with a clean neckline that defines the waist and pairs effortlessly with high-waisted pieces.",
    demoCredit: credit,
  },
  "kilentar-minata-dress": {
    category: "Women's dresses",
    galleryCount: 0,
    description:
      "The Minata Striped Midi Dress is handwoven from organic cotton and detailed with subtle vertical dyed cotton stripes that elongate the silhouette. Falling to a flattering midi length, the design balances ease and elegance, versatile enough to transition from day to evening.",
    demoCredit: credit,
  },
  "kilentar-ise-dress": {
    category: "Women's dresses",
    galleryCount: 0,
    description:
      "The Ise Mini Dress embodies modern luxury with architectural elegance. Made from Kilentar’s signature striped woven cotton, this strapless mini dress features a fitted waist that transitions into a softly flared skirt, finished with playful frayed hemlines.",
    demoCredit: credit,
  },
  "kilentar-aya-pants": {
    category: "Women's trousers",
    galleryCount: 0,
    description:
      "Crafted from 100% handwoven fabric, skillfully created by talented female artisans. The signature fabric, Faso Dan Fani, embodies tradition, quality, and elegance.",
    demoCredit: credit,
  },
  "kilentar-ajoyo-dress": {
    category: "Women's dresses",
    galleryCount: 0,
    description:
      "Experience the cultural richness of southwestern Nigeria with the Ajoyo Patched Vintage Fabric Dress. Crafted from handwoven vintage fabrics sourced from Ondo, Ogun, Oyo, and Osun states, each dress is a unique homage to traditional Yoruba craftsmanship.",
    demoCredit: credit,
  },
};
