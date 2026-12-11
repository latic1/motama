"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import type { CustomerOrder, CustomerProfile, SavedAddress } from "../../lib/account-types";
import { formatAddress } from "../../lib/account-types";
import { cartItemProblem, mainImage } from "../../lib/catalog-types";
import { useCurrency } from "../../lib/currency";
import { useShopRates } from "../ShopContent";
import { deliveryCharge, zoneFor, type ShopZone } from "../../lib/delivery-types";
import { placeOrder } from "../../lib/order-actions";
import { AddressFields, readAddress } from "../account/AccountPages";
import { OrderLines } from "../account/OrderParts";
import { PrimaryButton } from "../account/fields";
import { PageBanner } from "../sections";
import { useShopCatalog } from "../ShopCatalog";
import { shop, useShop } from "../shop-store";
import { Price } from "../Price";

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-b border-surface pb-8">
      <h2 className="flex items-center gap-3 text-xl font-medium">
        <span className="flex size-7 items-center justify-center rounded-full bg-black text-sm text-white">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Choice({
  checked,
  onChange,
  label,
  detail,
}: {
  checked: boolean;
  onChange: () => void;
  label: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-4 rounded-[10px] p-4 ring-inset transition-colors ${
        checked ? "bg-white ring-2 ring-black" : "bg-surface ring-1 ring-transparent hover:ring-black/20"
      }`}
    >
      <input type="radio" name="address" checked={checked} onChange={onChange} className="size-4 accent-black" />
      <span className="flex flex-1 flex-col gap-0.5 text-sm">
        <span className="font-medium">{label}</span>
        {detail && <span className="text-muted">{detail}</span>}
      </span>
    </label>
  );
}

const pesewas = (cedis: number) => Math.round(cedis * 100);

export function Checkout({
  profile,
  addresses,
  zones,
  countries,
}: {
  profile: CustomerProfile;
  addresses: SavedAddress[];
  zones: ShopZone[];
  countries: string[];
}) {
  const router = useRouter();
  const { cart } = useShop();
  // The cart is kept in the browser, so it's only known after the page loads.
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const { getProduct } = useShopCatalog();
  const currency = useCurrency();
  const rates = useShopRates();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Items taken off the shop, sold out or in a removed size can't be ordered.
  const lines = cart.flatMap((item) => {
    const product = getProduct(item.slug);
    return product && !cartItemProblem(product, item.size) ? [{ item, product }] : [];
  });
  const unavailable = cart.filter((item) => !lines.some((l) => l.item === item));
  const itemsPesewas = lines.reduce((n, l) => n + pesewas(l.product.price) * l.item.qty, 0);

  const defaultId = addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? "new";
  const [addressChoice, setAddressChoice] = useState<string>(defaultId);
  const addressId = addressChoice === "new" || addresses.some((a) => a.id === addressChoice) ? addressChoice : defaultId;
  const chosen = addresses.find((a) => a.id === addressId);
  // For a new address, the country and region are read as they're picked.
  const [newPlace, setNewPlace] = useState({ country: countries[0] ?? "Ghana", region: "Greater Accra" });
  const place = chosen ?? newPlace;
  const zone = zoneFor(zones, place.country, place.region);
  const { deliveryPesewas, dutiesPesewas } = zone ? deliveryCharge(zone, itemsPesewas) : { deliveryPesewas: 0, dutiesPesewas: 0 };
  const totalPesewas = itemsPesewas + deliveryPesewas + dutiesPesewas;
  const cedis = (p: number) => p / 100;
  const totalLines: [number, number][] = [
    ...lines.map((l): [number, number] => [l.product.price, l.item.qty]),
    [cedis(deliveryPesewas), 1],
    [cedis(dutiesPesewas), 1],
  ];

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!zone) return;
    const d = new FormData(e.currentTarget);
    const ordered = lines.map((l) => l.item);
    startTransition(async () => {
      setError(null);
      const result = await placeOrder({
        items: ordered.map((i) => ({ slug: i.slug, size: i.size, qty: i.qty, note: i.note })),
        address: chosen ? { id: chosen.id } : { new: readAddress(d), save: d.get("saveAddress") === "on" },
        currency,
        shownRate: rates.cedisPer[currency],
        expectedTotalPesewas: totalPesewas,
      });
      if (!result.ok) {
        setError(result.error);
        // Products, stock or delivery changed: show checkout with the latest.
        if (result.refresh) router.refresh();
        return;
      }
      // Only what was ordered leaves the cart; unavailable items stay.
      ordered.forEach((item) => shop.remove(item));
      router.push(`/checkout/confirmation?order=${result.number}`);
    });
  };

  if (!ready) return <PageBanner title="Checkout" />;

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
                longer available (
                {unavailable.map((i) => `${getProduct(i.slug)?.name ?? "removed item"}, size ${i.size}`).join("; ")}).{" "}
                {unavailable.length === 1 ? "It" : "They"} won&apos;t be part of this order and{" "}
                {unavailable.length === 1 ? "stays" : "stay"} in your cart.
              </p>
            )}

            <Step n={1} title="Contact">
              <p className="text-sm text-black/75">
                Signed in as <span className="font-medium text-black">{profile.email}</span>. We&apos;ll send updates about
                your order here.
              </p>
            </Step>

            <Step n={2} title="Delivery address">
              {addresses.length > 0 && (
                <div className="flex flex-col gap-2">
                  {addresses.map((a) => (
                    <Choice
                      key={a.id}
                      checked={addressId === a.id}
                      onChange={() => setAddressChoice(a.id)}
                      label={a.fullName}
                      detail={formatAddress(a)}
                    />
                  ))}
                  <Choice checked={addressId === "new"} onChange={() => setAddressChoice("new")} label="Use a new address" />
                </div>
              )}
              {addressId === "new" &&
                (countries.length === 0 ? (
                  <p className="text-sm text-sale">Delivery isn&apos;t set up yet, so orders can&apos;t be placed. Please check back soon.</p>
                ) : (
                  <div
                    className="flex flex-col gap-5"
                    onChange={(e) => {
                      const el = e.target as HTMLInputElement | HTMLSelectElement;
                      if (el.name === "country" || el.name === "region") {
                        const form = el.form;
                        if (!form) return;
                        const d = new FormData(form);
                        setNewPlace({ country: String(d.get("country") ?? ""), region: String(d.get("region") ?? "") });
                      }
                    }}
                  >
                    <AddressFields address={null} defaultName={profile.name} countries={countries} />
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" name="saveAddress" defaultChecked className="size-4 accent-black" />
                      Save this address to my account
                    </label>
                  </div>
                ))}
            </Step>

            <Step n={3} title="Delivery">
              {zone ? (
                <div className="flex items-center justify-between gap-4 rounded-[10px] bg-surface p-4 text-sm">
                  <span className="flex flex-col gap-0.5">
                    <span className="font-medium">{zone.name}</span>
                    {zone.time && <span className="text-muted">{zone.time}</span>}
                  </span>
                  <span className="font-medium">{deliveryPesewas === 0 ? "Free" : <Price amount={cedis(deliveryPesewas)} />}</span>
                </div>
              ) : (
                <p role="alert" className="text-sm text-sale">
                  We don&apos;t deliver to {place.region && place.country === "Ghana" ? place.region : place.country} yet. Please
                  choose another address.
                </p>
              )}
              {zone && zone.freeOverPesewas !== null && deliveryPesewas > 0 && (
                <p className="text-sm text-muted">
                  Spend <Price amount={cedis(zone.freeOverPesewas - itemsPesewas)} /> more for free delivery.
                </p>
              )}
              {dutiesPesewas > 0 && (
                <p className="text-sm text-muted">
                  Import duties of <Price amount={cedis(dutiesPesewas)} /> are paid by us and included in your total, so there&apos;s
                  nothing more to pay when your parcel arrives.
                </p>
              )}
            </Step>

            <Step n={4} title="Payment">
              <p className="rounded-[10px] bg-surface px-4 py-3 text-sm leading-[1.6] text-black/75">
                Online payment isn&apos;t available yet. Once you place your order, we&apos;ll contact you to arrange
                payment, and prepare your order as soon as it&apos;s paid.
              </p>
            </Step>

            {error && (
              <p role="alert" className="text-sm text-sale">
                {error}
              </p>
            )}
            <PrimaryButton
              type="submit"
              disabled={!zone || pending}
              className="h-12 w-full text-base md:w-auto md:self-start md:px-12"
            >
              {pending ? "Placing your order…" : <>Place order · <Price items={totalLines} /></>}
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
                  <span className="text-sm font-medium">
                    <Price amount={product.price} qty={item.qty} />
                  </span>
                </li>
              ))}
            </ul>
            <dl className="flex flex-col gap-2 border-t border-black/10 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd>
                  <Price items={totalLines.slice(0, -2)} />
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery</dt>
                <dd>{!zone ? "—" : deliveryPesewas === 0 ? "Free" : <Price amount={cedis(deliveryPesewas)} />}</dd>
              </div>
              {dutiesPesewas > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">Import duties</dt>
                  <dd>
                    <Price amount={cedis(dutiesPesewas)} />
                  </dd>
                </div>
              )}
              <div className="flex justify-between border-t border-black/10 pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd>
                  <Price items={totalLines} />
                </dd>
              </div>
            </dl>
            {currency !== "GHS" && (
              <p className="text-xs text-muted">
                Prices are set in Ghana cedis. Your total in cedis is <Price amount={cedis(totalPesewas)} code="GHS" />.
              </p>
            )}
            <Link href="/all-products" className="text-sm underline underline-offset-4">
              Continue shopping
            </Link>
          </aside>
        </div>
      </form>
    </>
  );
}

export function Confirmed({ order }: { order: CustomerOrder }) {
  return (
    <>
      <PageBanner title="Order placed" />
      <section className="gutter w-full pt-12 pb-20">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-black text-2xl text-white" aria-hidden>
              ✓
            </span>
            <h2 className="text-[32px] leading-[1.2] tracking-[-0.02em]">Thank you for your order</h2>
            <p className="text-base text-black/70">
              Your order number is <span className="font-medium text-black">{order.number}</span>.{" "}
              {order.status === "Awaiting payment"
                ? "We'll contact you shortly to arrange payment, and prepare your order once it's paid."
                : "We'll let you know when it ships."}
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
            <Link
              href="/account/orders"
              className="rounded-[2px] bg-black px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-85"
            >
              View my orders
            </Link>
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
