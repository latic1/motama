// What a signed-in customer sees in their account and at checkout.
// Amounts are in cedis, as the shop's <Price> expects.

export type CustomerProfile = { name: string; email: string; phone: string };

export type SavedAddress = {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  country: string;
  isDefault: boolean;
};

export type OrderStatus = "Awaiting payment" | "Processing" | "Shipped" | "Delivered" | "Cancelled";

export type CustomerOrder = {
  id: string;
  number: number;
  createdAt: string;
  status: OrderStatus;
  items: {
    /** Empty when the product is no longer on the shop. */
    slug: string;
    name: string;
    photo: string;
    size: string;
    qty: number;
    price: number;
    note: string;
  }[];
  discount: number;
  delivery: number;
  duties: number;
  address: string;
  tracking: string;
};

export const formatAddress = (a: Pick<SavedAddress, "line1" | "line2" | "city" | "region" | "country">) =>
  [a.line1, a.line2, a.city, a.region, a.country].filter(Boolean).join(", ");

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Accra" });

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

/** An order's lines and charges as [cedis, qty] pairs, for <Price items>. */
export const orderLines = (o: CustomerOrder, withCharges = true): [number, number][] => [
  ...o.items.map((i): [number, number] => [i.price, i.qty]),
  ...(withCharges ? ([[-o.discount, 1], [o.delivery, 1], [o.duties, 1]] as [number, number][]) : []),
];
