"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { useShopCatalog } from "../ShopCatalog";
import { cartItemProblem, mainImage } from "../../lib/catalog-types";
import {
  accounts,
  formatAddress,
  newOrderId,
  useAccount,
  type Order,
  type OrderItem,
} from "../account/account-store";
import { AddressFields, readAddress } from "../account/AccountPages";
import { DemoNotice, Field, PrimaryButton } from "../account/fields";
import { OrderLines } from "../account/OrderParts";
import { PageBanner } from "../sections";
import { shop, useShop } from "../shop-store";
import { Price } from "../Price";

// SAMPLE delivery prices in cedis (about the old $50 / $5 / $12). Change
// them, and the shipping policy, once delivery is decided.
const FREE_SHIPPING_FROM = 750;
const deliveryOptions = [
  { id: "standard", label: "Standard delivery", detail: "Within 3 working days", price: (sub: number) => (sub >= FREE_SHIPPING_FROM ? 0 : 80) },
  { id: "express", label: "Express delivery", detail: "Next working day", price: () => 180 },
] as const;

const paymentOptions = [
  { id: "momo", label: "Mobile Money", detail: "MTN, Telecel or AirtelTigo" },
  { id: "card", label: "Card", detail: "Visa, Mastercard, American Express" },
  { id: "paypal", label: "PayPal", detail: "Pay with your PayPal account" },
] as const;

function Step({ n, title, children, aside }: { n: number; title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-b border-surface pb-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-3 text-xl font-medium">
          <span className="flex size-7 items-center justify-center rounded-full bg-black text-sm text-white">{n}</span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Choice({
  name,
  value,
  checked,
  onChange,
  label,
  detail,
  right,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  label: ReactNode;
  detail?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-4 rounded-[10px] p-4 ring-inset transition-colors ${
        checked ? "bg-white ring-2 ring-black" : "bg-surface ring-1 ring-transparent hover:ring-black/20"
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="size-4 accent-black" />
      <span className="flex flex-1 flex-col gap-0.5 text-sm">
        <span className="font-medium">{label}</span>
        {detail && <span className="text-muted">{detail}</span>}
      </span>
      {right && <span className="text-sm font-medium">{right}</span>}
    </label>
  );
}

export function Checkout() {
  const router = useRouter();
  const { cart } = useShop();
  const { getProduct } = useShopCatalog();
  const { ready, account } = useAccount();

  // Items taken off the shop, sold out or in a removed size can't be ordered.
  const lines = cart.flatMap((item) => {
    const product = getProduct(item.slug);
    return product && !cartItemProblem(product, item.size) ? [{ item, product }] : [];
  });
  const unavailable = cart.filter((item) => !lines.some((l) => l.item === item));
  const subtotal = lines.reduce((n, l) => n + l.product.price * l.item.qty, 0);

  const saved = account?.addresses ?? [];
  const defaultId = saved.find((a) => a.isDefault)?.id ?? saved[0]?.id ?? "new";
  const [addressChoice, setAddressChoice] = useState<string | null>(null);
  // A chosen address may have been deleted since (e.g. in another tab): fall back.
  const addressId =
    addressChoice === "new" || saved.some((a) => a.id === addressChoice)
      ? (addressChoice as string)
      : defaultId;
  const [delivery, setDelivery] = useState<(typeof deliveryOptions)[number]["id"]>("standard");
  const [payment, setPayment] = useState<(typeof paymentOptions)[number]["id"]>("momo");

  const shipping = deliveryOptions.find((d) => d.id === delivery)!.price(subtotal);
  const totalLines: [number, number][] = [...lines.map((l): [number, number] => [l.product.price, l.item.qty]), [shipping, 1]];

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    let addressText: string;
    const chosen = saved.find((x) => x.id === addressId);
    if (!chosen) {
      const address = readAddress(d);
      addressText = `${address.fullName}, ${formatAddress({ ...address, id: "", isDefault: false })}, ${address.phone}`;
      if (account && d.get("saveAddress") === "on") {
        accounts.saveAddress({ ...address, isDefault: saved.length === 0 });
      }
    } else {
      addressText = `${chosen.fullName}, ${formatAddress(chosen)}, ${chosen.phone}`;
    }
    const items: OrderItem[] = lines.map(({ item, product }) => ({
      slug: item.slug,
      size: item.size,
      qty: item.qty,
      price: product.price,
      ...(item.note && { note: item.note }),
    }));
    accounts.placeOrder({
      id: newOrderId(),
      date: new Date().toISOString(),
      status: "Processing",
      items,
      shipping,
      address: addressText,
      sample: false,
    });
    // Only what was ordered leaves the cart; unavailable items stay, as the notice says.
    if (unavailable.length) lines.forEach(({ item }) => shop.remove(item));
    else shop.clearCart();
    router.push("/checkout/confirmation");
  };

  if (!ready) {
    return <PageBanner title="Checkout" />;
  }

  if (lines.length === 0) {
    return (
      <>
        <PageBanner title="Checkout" />
        <section className="gutter flex w-full flex-col items-center gap-5 pt-20 pb-24 text-center">
          <p className="text-[28px] leading-[1.2]">
            {unavailable.length ? "Nothing in your cart is available now." : "Your cart is empty."}
          </p>
          <p className="text-base text-black/70">
            {unavailable.length
              ? "These pieces were sold out, taken off the shop, or their size is no longer made. Choose something else, then come back to check out."
              : "Add something you love, then come back to check out."}
          </p>
          <Link
            href="/all-products"
            className="border border-black/10 px-9 py-4 text-base leading-none transition-colors hover:border-black hover:bg-black hover:text-white"
          >
            Return to shop
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      <PageBanner title="Checkout" />
      <form onSubmit={onSubmit} className="gutter w-full pt-10 pb-20">
        <div className="page-x grid items-start gap-10 lg:grid-cols-[1fr_400px] lg:gap-16">
          <div className="flex flex-col gap-8">
            {unavailable.length > 0 && (
              <p role="status" className="rounded-[10px] bg-sale/10 px-4 py-3 text-sm leading-[1.6] text-sale">
                {unavailable.length === 1 ? "1 item in your cart is" : `${unavailable.length} items in your cart are`} no
                longer available ({unavailable.map((i) => `${getProduct(i.slug)?.name ?? "removed item"}, size ${i.size}`).join("; ")}).{" "}
                {unavailable.length === 1 ? "It" : "They"} won&apos;t be part of this order and{" "}
                {unavailable.length === 1 ? "stays" : "stay"} in your cart.
              </p>
            )}

            <DemoNotice>
              no payment is taken and nothing is sent. Placing an order saves it in this browser
              {account ? " and adds it to your order history" : ""}.
            </DemoNotice>

            <Step
              n={1}
              title="Contact"
              aside={
                !account && (
                  <Link href="/account/sign-in?next=/checkout" className="text-sm underline underline-offset-4">
                    Have an account? Sign in
                  </Link>
                )
              }
            >
              {account ? (
                <p className="text-sm text-black/75">
                  Signed in as <span className="font-medium text-black">{account.profile.email}</span>
                </p>
              ) : (
                <Field label="Email" name="email" type="email" autoComplete="email" required hint="We'll send your order confirmation here." />
              )}
            </Step>

            <Step n={2} title="Delivery address">
              {saved.length > 0 && (
                <div className="flex flex-col gap-2">
                  {saved.map((a) => (
                    <Choice
                      key={a.id}
                      name="address"
                      value={a.id}
                      checked={addressId === a.id}
                      onChange={() => setAddressChoice(a.id)}
                      label={a.fullName}
                      detail={formatAddress(a)}
                    />
                  ))}
                  <Choice
                    name="address"
                    value="new"
                    checked={addressId === "new"}
                    onChange={() => setAddressChoice("new")}
                    label="Use a new address"
                  />
                </div>
              )}
              {addressId === "new" && (
                <div className="flex flex-col gap-5">
                  <AddressFields
                    address={null}
                    defaultName={account ? `${account.profile.firstName} ${account.profile.lastName}`.trim() : ""}
                  />
                  {account && (
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" name="saveAddress" defaultChecked className="size-4 accent-black" />
                      Save this address to my account
                    </label>
                  )}
                </div>
              )}
            </Step>

            <Step n={3} title="Delivery method">
              <div className="flex flex-col gap-2">
                {deliveryOptions.map((o) => {
                  const price = o.price(subtotal);
                  return (
                    <Choice
                      key={o.id}
                      name="delivery"
                      value={o.id}
                      checked={delivery === o.id}
                      onChange={() => setDelivery(o.id)}
                      label={o.label}
                      detail={o.detail}
                      right={price === 0 ? "Free" : <Price amount={price} />}
                    />
                  );
                })}
              </div>
              {subtotal < FREE_SHIPPING_FROM && (
                <p className="text-sm text-muted">
                  Spend <Price amount={FREE_SHIPPING_FROM - subtotal} /> more for free standard delivery.
                </p>
              )}
            </Step>

            <Step n={4} title="Payment">
              <div className="flex flex-col gap-2">
                {paymentOptions.map((o) => (
                  <Choice
                    key={o.id}
                    name="payment"
                    value={o.id}
                    checked={payment === o.id}
                    onChange={() => setPayment(o.id)}
                    label={o.label}
                    detail={o.detail}
                  />
                ))}
              </div>
              <p className="text-sm text-muted">
                Payment isn&apos;t connected yet, so no payment details are asked for.
              </p>
            </Step>

            <PrimaryButton type="submit" className="h-12 w-full text-base md:w-auto md:self-start md:px-12">
              Place order · <Price items={totalLines} />
            </PrimaryButton>
          </div>

          <aside className="flex flex-col gap-5 rounded-[10px] bg-surface p-6 lg:sticky lg:top-[104px]">
            <h2 className="text-xl font-medium">Order summary</h2>
            <ul className="flex flex-col gap-4">
              {lines.map(({ item, product }) => (
                <li key={`${item.slug}-${item.size}-${item.note ?? ""}`} className="flex gap-4">
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md">
                    <Image src={mainImage(product)} alt="" fill sizes="64px" className="object-cover" />
                    <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-black text-[10px] text-white">
                      {item.qty}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                    <span className="font-medium">{product.name}</span>
                    <span className="text-muted">Size {item.size}</span>
                    {item.note && <span className="text-xs text-muted italic">Note: {item.note}</span>}
                  </div>
                  <span className="text-sm font-medium"><Price amount={product.price} qty={item.qty} /></span>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-2 border-t border-black/10 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd><Price items={totalLines.slice(0, -1)} /></dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd>{shipping === 0 ? "Free" : <Price amount={shipping} />}</dd>
              </div>
              <div className="flex justify-between border-t border-black/10 pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd><Price items={totalLines} /></dd>
              </div>
            </dl>
            <Link href="/all-products" className="text-sm underline underline-offset-4">
              Continue shopping
            </Link>
          </aside>
        </div>
      </form>
    </>
  );
}

export function CheckoutConfirmation() {
  const { ready, account, lastOrder } = useAccount();
  if (!ready) return <PageBanner title="Order confirmed" />;

  if (!lastOrder) {
    return (
      <>
        <PageBanner title="Order confirmed" />
        <section className="gutter flex w-full flex-col items-center gap-5 pt-20 pb-24 text-center">
          <p className="text-base text-black/70">There&apos;s no recent order to show.</p>
          <Link href="/all-products" className="underline underline-offset-4">
            Continue shopping
          </Link>
        </section>
      </>
    );
  }

  return <Confirmed order={lastOrder} signedIn={Boolean(account)} />;
}

function Confirmed({ order, signedIn }: { order: Order; signedIn: boolean }) {
  return (
    <>
      <PageBanner title="Order confirmed" />
      <section className="gutter w-full pt-12 pb-20">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-black text-2xl text-white" aria-hidden>
              ✓
            </span>
            <h2 className="text-[32px] leading-[1.2] tracking-[-0.02em]">Thank you for your order</h2>
            <p className="text-base text-black/70">
              Your order number is <span className="font-medium text-black">{order.id}</span>. We&apos;ll
              let you know when it ships.
            </p>
          </div>
          <div className="rounded-[10px] bg-surface p-6">
            <OrderLines order={order} />
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <h3 className="font-medium">Delivering to</h3>
            <p className="leading-[1.6] text-black/75">{order.address}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {signedIn && (
              <Link
                href="/account/orders"
                className="rounded-[2px] bg-black px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-85"
              >
                View my orders
              </Link>
            )}
            <Link
              href="/all-products"
              className="rounded-[2px] px-6 py-3 text-sm font-medium ring-1 ring-black ring-inset transition-colors hover:bg-black hover:text-white"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
