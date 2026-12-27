"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import {
  deleteAddress,
  saveAddress,
  setDefaultAddress,
  updateProfile,
  type AccountResult,
} from "../../lib/account-actions";
import {
  firstName,
  formatAddress,
  formatDate,
  orderLines,
  type CustomerOrder,
  type CustomerProfile,
  type SavedAddress,
} from "../../lib/account-types";
import { Price } from "../Price";
import { useShop } from "../shop-store";
import { ConfirmEmailNotice } from "./AuthForms";
import { Field, PrimaryButton, SecondaryButton, SelectField } from "./fields";
import { OrderLines, OrderThumbs, StatusBadge } from "./OrderParts";
import { REGIONS } from "./regions";

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 rounded-[10px] bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

const cardLink = "text-sm underline underline-offset-4 hover:text-sale";
const itemCount = (o: CustomerOrder) => o.items.reduce((n, i) => n + i.qty, 0);

/* ---------- Overview ---------- */

export function AccountOverview({
  profile,
  emailConfirmed,
  latest,
  defaultAddress,
}: {
  profile: CustomerProfile;
  emailConfirmed: boolean;
  latest: CustomerOrder | undefined;
  defaultAddress: SavedAddress | undefined;
}) {
  const { favourites } = useShop();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2 className="text-[28px] leading-[1.2] tracking-[-0.02em] md:text-[32px]">Hello, {firstName(profile.name)}</h2>
        <p className="text-base text-black/70">
          From here you can follow your orders, update your details and manage your addresses.
        </p>
      </div>

      {!emailConfirmed && <ConfirmEmailNotice email={profile.email} />}

      <div className="grid gap-2 md:grid-cols-2">
        <Card title="Latest order" action={<Link href="/account/orders" className={cardLink}>All orders</Link>}>
          {latest ? (
            <Link href="/account/orders" className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-2 text-sm">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  Order {latest.number} <StatusBadge status={latest.status} />
                </span>
                <span className="text-muted">
                  {formatDate(latest.createdAt)} · <Price items={orderLines(latest)} />
                </span>
              </div>
              <OrderThumbs order={latest} />
            </Link>
          ) : (
            <p className="text-sm text-muted">You haven&apos;t placed an order yet.</p>
          )}
        </Card>

        <Card title="Your details" action={<Link href="/account/profile" className={cardLink}>Edit</Link>}>
          <div className="flex flex-col gap-1 text-sm">
            <span className="font-medium">{profile.name}</span>
            <span className="text-muted">{profile.email}</span>
            {profile.phone && <span className="text-muted">{profile.phone}</span>}
          </div>
        </Card>

        <Card title="Default address" action={<Link href="/account/addresses" className={cardLink}>Manage</Link>}>
          {defaultAddress ? (
            <p className="text-sm leading-[1.6] text-black/75">
              <span className="font-medium text-black">{defaultAddress.fullName}</span>
              <br />
              {formatAddress(defaultAddress)}
            </p>
          ) : (
            <p className="text-sm text-muted">No address saved yet.</p>
          )}
        </Card>

        <Card title="Favourites" action={<Link href="/favourites" className={cardLink}>View</Link>}>
          <p className="text-sm text-black/75">
            {favourites.length === 0
              ? "You haven't saved any products yet."
              : `${favourites.length} saved ${favourites.length === 1 ? "product" : "products"}.`}
          </p>
        </Card>
      </div>
    </div>
  );
}

/* ---------- Orders ---------- */

export function AccountOrders({ orders }: { orders: CustomerOrder[] }) {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-[28px] leading-[1.2] tracking-[-0.02em]">Your orders</h2>
      {orders.length === 0 ? (
        <p className="text-base text-muted">
          No orders yet.{" "}
          <Link href="/all-products" className="text-black underline underline-offset-4">
            Start shopping
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {orders.map((order) => (
            <li key={order.id}>
              <details className="group rounded-[10px] bg-surface open:bg-white open:ring-1 open:ring-surface">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                  <div className="flex flex-col gap-1.5">
                    <span className="flex flex-wrap items-center gap-2 font-medium">
                      Order {order.number} <StatusBadge status={order.status} />
                    </span>
                    <span className="text-sm text-muted">
                      {formatDate(order.createdAt)} · {itemCount(order)} {itemCount(order) === 1 ? "item" : "items"} ·{" "}
                      <Price items={orderLines(order)} />
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <OrderThumbs order={order} />
                    <span aria-hidden className="text-xl transition-transform group-open:rotate-45">
                      +
                    </span>
                  </div>
                </summary>
                <div className="grid gap-8 border-t border-surface p-5 md:grid-cols-[1fr_280px]">
                  <OrderLines order={order} />
                  <div className="flex flex-col gap-4 text-sm">
                    <div className="flex flex-col gap-2">
                      <h3 className="font-medium">Delivery address</h3>
                      <p className="leading-[1.6] text-black/75">{order.address}</p>
                    </div>
                    {order.tracking && (
                      <div className="flex flex-col gap-2">
                        <h3 className="font-medium">Tracking</h3>
                        <p className="leading-[1.6] text-black/75">{order.tracking}</p>
                      </div>
                    )}
                    {order.status === "Awaiting payment" && (
                      <p className="rounded-[10px] bg-ribbon/30 p-3 leading-[1.6]">
                        We&apos;ll contact you to arrange payment. Your order is prepared once it&apos;s paid.
                      </p>
                    )}
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Saving ---------- */

type Message = { ok: boolean; text: string } | null;

/** Runs a server action, then shows its error or a confirmation. */
function useSave() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<Message>(null);
  const run = (action: () => Promise<AccountResult>, done: string, after?: () => void) =>
    startTransition(async () => {
      setMessage(null);
      const result = await action();
      if (result.ok) {
        setMessage({ ok: true, text: done });
        after?.();
      } else setMessage({ ok: false, text: result.error });
    });
  return { pending, message, run };
}

function MessageText({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-stock" : "text-sale"}`}>
      {message.text}
    </p>
  );
}

/* ---------- Profile ---------- */

export function AccountProfile({ profile }: { profile: CustomerProfile }) {
  const { pending, message, run } = useSave();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    run(() => updateProfile({ name: d.get("name"), phone: d.get("phone") }), "Your details have been saved.");
  };

  return (
    <form onSubmit={onSubmit} className="flex max-w-[560px] flex-col gap-5">
      <h2 className="text-[28px] leading-[1.2] tracking-[-0.02em]">Your details</h2>
      <Field label="Full name" name="name" defaultValue={profile.name} autoComplete="name" required maxLength={120} />
      <Field
        label="Email"
        name="email"
        type="email"
        value={profile.email}
        readOnly
        required
        hint="To change the email you sign in with, please contact us."
      />
      <Field label="Phone" name="phone" type="tel" defaultValue={profile.phone} autoComplete="tel" placeholder="+233 …" maxLength={40} />
      <MessageText message={message} />
      <PrimaryButton type="submit" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </PrimaryButton>
    </form>
  );
}

/* ---------- Addresses ---------- */

export function AccountAddresses({
  addresses,
  countries,
  defaultName,
}: {
  addresses: SavedAddress[];
  countries: string[];
  defaultName: string;
}) {
  // null: list view; "new": adding; otherwise the address being edited.
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
  const { pending, message, run } = useSave();

  if (editing) {
    return (
      <AddressForm
        address={editing === "new" ? null : editing}
        defaultName={defaultName}
        countries={countries}
        isFirst={addresses.length === 0}
        onDone={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-[28px] leading-[1.2] tracking-[-0.02em]">Your addresses</h2>
        <PrimaryButton type="button" onClick={() => setEditing("new")}>
          Add address
        </PrimaryButton>
      </div>
      <MessageText message={message} />
      {addresses.length === 0 ? (
        <p className="text-base text-muted">You haven&apos;t saved an address yet.</p>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex flex-col gap-4 rounded-[10px] bg-surface p-6">
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm leading-[1.7] text-black/75">
                  <span className="font-medium text-black">{a.fullName}</span>
                  <br />
                  {formatAddress(a)}
                  {a.phone && (
                    <>
                      <br />
                      {a.phone}
                    </>
                  )}
                </p>
                {a.isDefault && <span className="shrink-0 rounded-full bg-black px-2.5 py-1 text-xs text-white">Default</span>}
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <button type="button" onClick={() => setEditing(a)} className="cursor-pointer underline underline-offset-4">
                  Edit
                </button>
                {!a.isDefault && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => setDefaultAddress(a.id), "Default address changed.")}
                    className="cursor-pointer underline underline-offset-4"
                  >
                    Make default
                  </button>
                )}
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => deleteAddress(a.id), "Address deleted.")}
                  className="cursor-pointer text-sale underline underline-offset-4"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Address form fields. Ghana addresses choose a region; abroad, the region is free text. */
export function AddressFields({
  address,
  defaultName,
  countries,
}: {
  address: Partial<SavedAddress> | null;
  defaultName: string;
  countries: string[];
}) {
  const [country, setCountry] = useState(
    address?.country && countries.includes(address.country) ? address.country : (countries[0] ?? "Ghana"),
  );
  const ghana = country === "Ghana";
  return (
    <>
      <Field label="Full name" name="fullName" defaultValue={address?.fullName ?? defaultName} autoComplete="name" required maxLength={120} />
      <Field
        label="Address"
        name="line1"
        defaultValue={address?.line1}
        autoComplete="address-line1"
        placeholder={ghana ? "House number and street, or digital address" : "House number and street"}
        required
        maxLength={200}
      />
      <Field label="Apartment, landmark" name="line2" defaultValue={address?.line2} autoComplete="address-line2" maxLength={200} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Town / city" name="city" defaultValue={address?.city} autoComplete="address-level2" required maxLength={120} />
        {ghana ? (
          <SelectField
            key="gh"
            label="Region"
            name="region"
            defaultValue={address?.region && REGIONS.includes(address.region) ? address.region : "Greater Accra"}
          >
            {REGIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </SelectField>
        ) : (
          <Field
            key="abroad"
            label="State, county or province"
            name="region"
            defaultValue={address?.country === country ? address?.region : ""}
            autoComplete="address-level1"
            maxLength={120}
          />
        )}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Country" name="country" value={country} onChange={(e) => setCountry(e.target.value)}>
          {countries.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectField>
        <Field
          label="Phone"
          name="phone"
          type="tel"
          defaultValue={address?.phone}
          autoComplete="tel"
          placeholder={ghana ? "+233 …" : "With country code"}
          required
          maxLength={40}
        />
      </div>
    </>
  );
}

/** The address fields of a form, as sent to the server (which checks them). */
export function readAddress(d: FormData) {
  const s = (k: string) => String(d.get(k) ?? "").trim();
  return {
    fullName: s("fullName"),
    line1: s("line1"),
    line2: s("line2"),
    city: s("city"),
    region: s("region"),
    country: s("country"),
    phone: s("phone"),
  };
}

function AddressForm({
  address,
  defaultName,
  countries,
  isFirst,
  onDone,
}: {
  address: SavedAddress | null;
  defaultName: string;
  countries: string[];
  isFirst: boolean;
  onDone: () => void;
}) {
  const { pending, message, run } = useSave();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    run(
      () => saveAddress({ id: address?.id, address: readAddress(d), isDefault: isFirst || d.get("isDefault") === "on" }),
      "Address saved.",
      onDone,
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex max-w-[560px] flex-col gap-5">
      <h2 className="text-[28px] leading-[1.2] tracking-[-0.02em]">{address ? "Edit address" : "Add an address"}</h2>
      {countries.length === 0 ? (
        <p className="text-sm text-sale">Delivery isn&apos;t set up yet, so addresses can&apos;t be added. Please check back soon.</p>
      ) : (
        <AddressFields address={address} defaultName={defaultName} countries={countries} />
      )}
      {!isFirst && (
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} className="size-4 accent-black" />
          Use as my default address
        </label>
      )}
      <MessageText message={message} />
      <div className="flex gap-3">
        <PrimaryButton type="submit" disabled={pending || countries.length === 0}>
          {pending ? "Saving…" : "Save address"}
        </PrimaryButton>
        <SecondaryButton type="button" onClick={onDone}>
          Cancel
        </SecondaryButton>
      </div>
    </form>
  );
}
