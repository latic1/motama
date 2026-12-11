"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useShop } from "../shop-store";
import {
  accounts,
  formatAddress,
  formatDate,
  orderLines,
  type Account,
  type Address,
} from "./account-store";
import { AccountShell } from "./AccountShell";
import { Field, PrimaryButton, REGIONS, SecondaryButton, SelectField } from "./fields";
import { OrderLines, OrderThumbs, SampleBadge, StatusBadge } from "./OrderParts";
import { Price } from "../Price";

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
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

/* ---------- Overview ---------- */

export function AccountOverview() {
  return <AccountShell>{(account) => <Overview account={account} />}</AccountShell>;
}

function Overview({ account }: { account: Account }) {
  const { favourites } = useShop();
  const { profile, orders, addresses } = account;
  const latest = [...orders].sort((a, b) => b.date.localeCompare(a.date))[0];
  const defaultAddress = addresses.find((a) => a.isDefault);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2 className="text-[28px] leading-[1.2] tracking-[-0.02em] md:text-[32px]">
          Hello, {profile.firstName}
        </h2>
        <p className="text-base text-black/70">
          From here you can follow your orders, update your details and manage your addresses.
        </p>
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        <Card title="Latest order" action={<Link href="/account/orders" className={cardLink}>All orders</Link>}>
          {latest ? (
            <Link href="/account/orders" className="flex items-center justify-between gap-4">
              <div className="flex flex-col gap-2 text-sm">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {latest.id} <StatusBadge status={latest.status} />
                  {latest.sample && <SampleBadge />}
                </span>
                <span className="text-muted">
                  {formatDate(latest.date)} · <Price items={orderLines(latest)} />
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
            <span className="font-medium">
              {profile.firstName} {profile.lastName}
            </span>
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

export function AccountOrders() {
  return (
    <AccountShell>
      {(account) => {
        const orders = [...account.orders].sort((a, b) => b.date.localeCompare(a.date));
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
                            Order {order.id} <StatusBadge status={order.status} />
                            {order.sample && <SampleBadge />}
                          </span>
                          <span className="text-sm text-muted">
                            {formatDate(order.date)} · {order.items.reduce((n, i) => n + i.qty, 0)} items ·{" "}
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
                        <div className="flex flex-col gap-2 text-sm">
                          <h3 className="font-medium">Delivery address</h3>
                          <p className="leading-[1.6] text-black/75">
                            {order.address || "No address recorded for this sample order."}
                          </p>
                        </div>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      }}
    </AccountShell>
  );
}

/* ---------- Profile ---------- */

export function AccountProfile() {
  return <AccountShell>{(account) => <ProfileForm account={account} />}</AccountShell>;
}

function ProfileForm({ account }: { account: Account }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const err = accounts.updateProfile({
      firstName: String(d.get("firstName")).trim(),
      lastName: String(d.get("lastName")).trim(),
      email: String(d.get("email")),
      phone: String(d.get("phone")).trim(),
    });
    setMessage(err ? { ok: false, text: err } : { ok: true, text: "Your details have been saved." });
  };

  const p = account.profile;
  return (
    <form onSubmit={onSubmit} className="flex max-w-[560px] flex-col gap-5">
      <h2 className="text-[28px] leading-[1.2] tracking-[-0.02em]">Your details</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" name="firstName" defaultValue={p.firstName} autoComplete="given-name" required />
        <Field label="Last name" name="lastName" defaultValue={p.lastName} autoComplete="family-name" required />
      </div>
      <Field label="Email" name="email" type="email" defaultValue={p.email} autoComplete="email" required />
      <Field label="Phone" name="phone" type="tel" defaultValue={p.phone} autoComplete="tel" placeholder="+233 …" />
      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-stock" : "text-sale"}`}>
          {message.text}
        </p>
      )}
      <PrimaryButton type="submit" className="self-start">
        Save changes
      </PrimaryButton>
    </form>
  );
}

/* ---------- Addresses ---------- */

export function AccountAddresses() {
  return <AccountShell>{(account) => <Addresses account={account} />}</AccountShell>;
}

function Addresses({ account }: { account: Account }) {
  // null: list view; "new": adding; otherwise the address being edited.
  const [editing, setEditing] = useState<Address | "new" | null>(null);

  if (editing) {
    return (
      <AddressForm
        address={editing === "new" ? null : editing}
        defaultName={`${account.profile.firstName} ${account.profile.lastName}`.trim()}
        isFirst={account.addresses.length === 0}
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
      {account.addresses.length === 0 ? (
        <p className="text-base text-muted">You haven&apos;t saved an address yet.</p>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {account.addresses.map((a) => (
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
                {a.isDefault && (
                  <span className="shrink-0 rounded-full bg-black px-2.5 py-1 text-xs text-white">Default</span>
                )}
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <button type="button" onClick={() => setEditing(a)} className="cursor-pointer underline underline-offset-4">
                  Edit
                </button>
                {!a.isDefault && (
                  <button
                    type="button"
                    onClick={() => accounts.setDefaultAddress(a.id)}
                    className="cursor-pointer underline underline-offset-4"
                  >
                    Make default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => accounts.deleteAddress(a.id)}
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

export function AddressFields({ address, defaultName }: { address: Partial<Address> | null; defaultName: string }) {
  return (
    <>
      <Field label="Full name" name="fullName" defaultValue={address?.fullName ?? defaultName} autoComplete="name" required />
      <Field label="Address" name="line1" defaultValue={address?.line1} autoComplete="address-line1" placeholder="House number and street, or digital address" required />
      <Field label="Apartment, landmark" name="line2" defaultValue={address?.line2} autoComplete="address-line2" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Town / city" name="city" defaultValue={address?.city} autoComplete="address-level2" required />
        <SelectField label="Region" name="region" defaultValue={address?.region ?? "Greater Accra"}>
          {REGIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </SelectField>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Country" name="country" defaultValue={address?.country ?? "Ghana"}>
          <option>Ghana</option>
        </SelectField>
        <Field label="Phone" name="phone" type="tel" defaultValue={address?.phone} autoComplete="tel" placeholder="+233 …" required />
      </div>
    </>
  );
}

export function readAddress(d: FormData): Omit<Address, "id" | "isDefault"> {
  const s = (k: string) => String(d.get(k) ?? "").trim();
  return {
    fullName: s("fullName"),
    line1: s("line1"),
    line2: s("line2"),
    city: s("city"),
    region: s("region"),
    country: s("country") || "Ghana",
    phone: s("phone"),
  };
}

function AddressForm({
  address,
  defaultName,
  isFirst,
  onDone,
}: {
  address: Address | null;
  defaultName: string;
  isFirst: boolean;
  onDone: () => void;
}) {
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    accounts.saveAddress({
      ...readAddress(d),
      id: address?.id,
      isDefault: isFirst || d.get("isDefault") === "on",
    });
    onDone();
  };

  return (
    <form onSubmit={onSubmit} className="flex max-w-[560px] flex-col gap-5">
      <h2 className="text-[28px] leading-[1.2] tracking-[-0.02em]">
        {address ? "Edit address" : "Add an address"}
      </h2>
      <AddressFields address={address} defaultName={defaultName} />
      {!isFirst && (
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} className="size-4 accent-black" />
          Use as my default address
        </label>
      )}
      <div className="flex gap-3">
        <PrimaryButton type="submit">Save address</PrimaryButton>
        <SecondaryButton type="button" onClick={onDone}>
          Cancel
        </SecondaryButton>
      </div>
    </form>
  );
}
