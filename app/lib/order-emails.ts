import "server-only";

import { asc, eq } from "drizzle-orm";
import { getDb } from "../db";
import { customers, orderItems, orders, user } from "../db/schema";
import { getShopContent } from "./content";
import { sendEmail } from "./email";
import { buildEmail, siteUrl, type EmailContent, type EmailRow } from "./email-layout";
import { forEmail, greeting } from "./safe-text";

// Emails about orders. Call these after the order is saved, inside next's
// after(), so a slow or failed email never holds up or undoes the order.
// Which ones are sent is set in Admin → Settings → Messages to customers.

export type OrderEmailEvent =
  | { kind: "orderPlaced" | "paymentConfirmed" | "shipped" | "delivered" }
  /** `pesewas`: the amount just given back; 0 when nothing had been paid. */
  | { kind: "refunded" | "cancelled"; pesewas: number };

const cedis = (pesewas: number) => {
  const decimals = pesewas % 100 === 0 ? 0 : 2;
  return `GH₵${(pesewas / 100).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
};

async function load(orderId: string) {
  const db = getDb();
  const [[row], items] = await Promise.all([
    db
      .select({ order: orders, name: customers.name, email: customers.email, accountEmail: user.email, hasAccount: customers.userId })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .leftJoin(user, eq(user.id, customers.userId))
      .where(eq(orders.id, orderId)),
    db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.name), asc(orderItems.id)),
  ]);
  if (!row) return null;
  const { order } = row;
  const total =
    items.reduce((n, it) => n + it.pricePesewas * it.qty, 0) - order.discountPesewas + order.deliveryPesewas + order.dutiesPesewas;
  const rows: EmailRow[] = [
    ...items.map((it) => ({ label: `${it.name}, size ${it.size} × ${it.qty}`, value: cedis(it.pricePesewas * it.qty) })),
    ...(order.discountPesewas ? [{ label: "Discount", value: `−${cedis(order.discountPesewas)}` }] : []),
    { label: "Delivery", value: order.deliveryPesewas ? cedis(order.deliveryPesewas) : "Free" },
    ...(order.dutiesPesewas ? [{ label: "Import duties", value: cedis(order.dutiesPesewas) }] : []),
    { label: "Total", value: cedis(total), strong: true },
  ];
  // Only the town: the email may have been mistyped, so it shouldn't hand a
  // stranger the customer's street and phone number.
  const place = [order.address.city, order.address.region, order.address.country].map((s) => forEmail(s ?? "")).filter(Boolean).join(", ");
  return { ...row, rows, place, to: row.accountEmail ?? row.email };
}

export async function emailCustomerAboutOrder(orderId: string, event: OrderEmailEvent) {
  try {
    const { messages } = await getShopContent();
    if (!messages.email[event.kind]) return;
    const found = await load(orderId);
    if (!found?.to) return;
    const { order, rows, place } = found;
    const n = order.number;
    const hello = greeting(found.name);
    let c: EmailContent;
    switch (event.kind) {
      case "orderPlaced":
        c = {
          subject: `We've received your order ${n}`,
          heading: "Thank you for your order",
          paragraphs: [
            hello,
            `We've received order ${n}. We'll contact you shortly to arrange payment, and prepare your order once it's paid.`,
            ...(place ? [`Delivering to: ${place}`] : []),
          ],
          rows,
        };
        break;
      case "paymentConfirmed":
        c = {
          subject: `Payment received for order ${n}`,
          heading: "We've received your payment",
          paragraphs: [hello, `Thank you. Order ${n} is paid, and we're getting it ready. We'll let you know when it's on its way.`],
          rows,
        };
        break;
      case "shipped":
        c = {
          subject: `Your order ${n} is on its way`,
          heading: "Your order is on its way",
          paragraphs: [
            hello,
            `Order ${n} has left us${place ? ` for ${place}` : ""}.`,
            ...(order.tracking ? [`Tracking or waybill number: ${order.tracking}`] : []),
          ],
          rows,
        };
        break;
      case "delivered":
        c = {
          subject: `Your order ${n} was delivered`,
          heading: "Your order was delivered",
          paragraphs: [hello, `Order ${n} has been delivered. We hope you love it. If anything isn't right, please get in touch.`],
        };
        break;
      case "refunded":
        c = {
          subject: `Refund for order ${n}`,
          heading: "We've made your refund",
          paragraphs: [hello, `We've refunded ${cedis(event.pesewas)} for order ${n}. It can take a few days to reach you.`],
        };
        break;
      case "cancelled":
        c = {
          subject: `Order ${n} was cancelled`,
          heading: "Your order was cancelled",
          paragraphs: [
            hello,
            event.pesewas > 0
              ? `Order ${n} was cancelled and ${cedis(event.pesewas)} refunded. It can take a few days to reach you.`
              : order.refundedPesewas > 0
                ? `Order ${n} was cancelled. Your payment had already been refunded.`
                : `Order ${n} was cancelled. You haven't been charged.`,
          ],
        };
        break;
    }
    await sendEmail({
      to: found.to,
      ...buildEmail({
        ...c,
        // Orders recorded by hand may belong to someone without an account.
        button: found.hasAccount
          ? { label: "View my orders", href: siteUrl("/account/orders") }
          : { label: "Contact us", href: siteUrl("/contact") },
        note: "Questions about your order? Reply to this email.",
      }),
    });
  } catch (e) {
    console.error(`The ${event.kind} email for an order failed`, e);
  }
}

/** Tells the owner about a new website order, at the shop's own address. */
export async function emailOwnerNewOrder(orderId: string) {
  try {
    const { content, messages } = await getShopContent();
    const to = content.site.email;
    if (!messages.ownerNewOrder || !to || to.endsWith(".example")) return;
    const found = await load(orderId);
    if (!found) return;
    const { order, rows, place } = found;
    const name = forEmail(found.name) || "a customer";
    const phone = order.address.phone.replace(/[^\d+\s()-]/g, "");
    await sendEmail({
      to,
      ...buildEmail({
        subject: `New order ${order.number} from ${name}`,
        heading: `New order ${order.number}`,
        paragraphs: [`This order from ${name} was placed on the website. It's waiting for payment.`, `Delivering to: ${place}\nPhone: ${phone}`],
        rows,
        button: { label: "Open the order", href: siteUrl(`/admin/orders/${order.id}`) },
      }),
    });
  } catch (e) {
    console.error("The new order email to the owner failed", e);
  }
}
