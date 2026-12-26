"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChatIcon, ChevronIcon, MailIcon, PhoneIcon } from "../_components/icons";
import {
  Badge,
  Card,
  Chips,
  ConfirmButton,
  Detail,
  Empty,
  listClass,
  PageHeader,
  SaveBar,
  SearchBox,
  TextArea,
  TextField,
  useDraft,
} from "../_components/ui";
import { cedis, CURRENCY_NAME, longDate, orderTotal, phoneDigits } from "../_lib/format";
import { deleteCustomer, saveCustomer } from "../_lib/sales-actions";
import { useAdmin } from "../_lib/store";
import type { Customer } from "../_lib/types";
import { OrderLine } from "./Dashboard";

type Show = "all" | "ghana" | "abroad" | "promos";

export function CustomerList() {
  const { customers, orders } = useAdmin();
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<Show>("all");
  const q = query.trim().toLowerCase();
  const digits = phoneDigits(q);

  const stats = (c: Customer) => {
    const mine = orders.filter((o) => o.customerId === c.id && !o.cancelled);
    return { count: mine.length, spent: mine.reduce((n, o) => n + orderTotal(o) - o.payment.refunded, 0) };
  };
  const test: Record<Show, (c: Customer) => boolean> = {
    all: () => true,
    ghana: (c) => c.country === "Ghana",
    abroad: (c) => c.country !== "Ghana",
    promos: (c) => c.promoOptIn.on,
  };
  const list = customers
    .filter(test[show])
    .filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (digits.length >= 4 && phoneDigits(c.whatsapp).includes(digits)),
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="Customers" />
      <div className="flex flex-col gap-3">
        <Chips
          label="Show"
          value={show}
          onChange={setShow}
          options={(
            [
              ["all", "All"],
              ["ghana", "In Ghana"],
              ["abroad", "Abroad"],
              ["promos", "Get promos"],
            ] as const
          ).map(([value, label]) => ({ value, label, count: customers.filter(test[value]).length }))}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Name, phone or email" />
        {list.length === 0 ? (
          <Empty title={customers.length ? "No customers match" : "No customers yet"}>
            {customers.length ? "Try a different search." : "Customers appear here when they create an account."}
          </Empty>
        ) : (
          <ul className={listClass}>
            {list.map((c) => {
              const s = stats(c);
              return (
                <li key={c.id}>
                  <Link href={`/admin/customers/${c.id}`} className="group flex items-center gap-3 px-3 py-3 md:px-4">
                    <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-[14px] font-semibold">
                      {c.name
                        .split(" ")
                        .map((w) => w[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-medium group-hover:underline">{c.name}</span>
                      <span className="truncate text-[13px] text-muted-foreground">
                        {c.whatsapp}
                        {c.country !== "Ghana" && ` · ${c.country}`}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-0.5 text-right">
                      <span className="text-[15px] font-medium tabular-nums">{cedis(s.spent)}</span>
                      <span className="text-[13px] text-muted-foreground">
                        {s.count} {s.count === 1 ? "order" : "orders"}
                      </span>
                    </div>
                    <ChevronIcon className="size-4 text-muted-foreground/60" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

export function CustomerRoute() {
  const { id } = useParams<{ id: string }>();
  const { customers } = useAdmin();
  const c = customers.find((x) => x.id === id);
  if (!c)
    return (
      <>
        <PageHeader title="Customer not found" back={{ href: "/admin/customers", label: "Customers" }} />
        <Empty title="This customer doesn't exist">Their account may have been deleted.</Empty>
      </>
    );
  return <CustomerDetail source={c} />;
}

function CustomerDetail({ source }: { source: Customer }) {
  const router = useRouter();
  const { orders } = useAdmin();
  const { draft: c, setDraft, dirty, discard } = useDraft(source);
  const mine = orders.filter((o) => o.customerId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const spent = mine.filter((o) => !o.cancelled).reduce((n, o) => n + orderTotal(o) - o.payment.refunded, 0);
  const [tag, setTag] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  return (
    <>
      <PageHeader back={{ href: "/admin/customers", label: "Customers" }} eyebrow={`Customer since ${longDate(c.joinedAt)}`} title={c.name} />
      <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4 md:gap-6">
          <dl className="grid grid-cols-3 gap-2 md:gap-3">
            {[
              ["Orders", String(mine.filter((o) => !o.cancelled).length)],
              ["Spent", cedis(spent)],
              ["Shops in", c.currency],
            ].map(([label, v]) => (
              <div key={label} className="flex flex-col gap-1 rounded-lg border bg-card p-3">
                <dt className="text-[13px] text-muted-foreground">{label}</dt>
                <dd className="text-[18px] font-semibold tabular-nums md:text-[22px]" title={label === "Shops in" ? CURRENCY_NAME[c.currency] : undefined}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <Card title="Orders">
            {mine.length === 0 ? (
              <p className="text-[15px] text-muted-foreground">No orders yet.</p>
            ) : (
              <ul className="-my-2 divide-y">
                {mine.map((o) => (
                  <OrderLine key={o.id} o={o} name="" />
                ))}
              </ul>
            )}
          </Card>
          <Card title="Notes">
            <TextArea
              label="Only you see these"
              rows={3}
              value={c.notes}
              onChange={(e) => setDraft({ ...c, notes: e.target.value })}
              placeholder="e.g. Prefers delivery after 4pm"
            />
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Tags</span>
              <div className="flex flex-wrap gap-2">
                {c.tags.map((t) => (
                  <Button
                    key={t}
                    type="button"
                    variant="secondary"
                    onClick={() => setDraft({ ...c, tags: c.tags.filter((x) => x !== t) })}
                    className="gap-1.5 rounded-full px-3"
                    aria-label={`Remove tag ${t}`}
                  >
                    {t} <span aria-hidden>×</span>
                  </Button>
                ))}
              </div>
              <div className="flex gap-2">
                <TextField label="New tag" className="flex-1" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="e.g. Wholesale" />
                <Button
                  type="button"
                  variant="outline"
                  className="self-end"
                  disabled={!tag.trim()}
                  onClick={() => {
                    setDraft({ ...c, tags: [...new Set([...c.tags, tag.trim()])] });
                    setTag("");
                  }}
                >
                  Add
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4 md:gap-6">
          <Card title="Contact">
            <dl className="flex flex-col gap-3">
              <Detail label="WhatsApp">{c.whatsapp}</Detail>
              <Detail label="Email">{c.email}</Detail>
              <Detail label="Country">{c.country}</Detail>
            </dl>
            <div className="grid grid-cols-3 gap-2">
              <a href={`https://wa.me/${phoneDigits(c.whatsapp)}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", className: "px-2" })} aria-label="WhatsApp">
                <ChatIcon className="size-5" />
              </a>
              <a href={`tel:+${phoneDigits(c.whatsapp)}`} className={buttonVariants({ variant: "outline", className: "px-2" })} aria-label="Call">
                <PhoneIcon className="size-5" />
              </a>
              {c.email && (
                <a href={`mailto:${c.email}`} className={buttonVariants({ variant: "outline", className: "px-2" })} aria-label="Email">
                  <MailIcon className="size-5" />
                </a>
              )}
            </div>
          </Card>
          <Card title="Promotions">
            <div className="flex items-center gap-2">
              {c.promoOptIn.on ? <Badge tone="good">Agreed to WhatsApp promos</Badge> : <Badge tone="quiet">No promos</Badge>}
            </div>
            <p className="text-[13px] text-muted-foreground">
              {c.promoOptIn.on && c.promoOptIn.at
                ? `They ticked “Send me offers” on ${longDate(c.promoOptIn.at)}. Only they can change this, from their account or by replying STOP.`
                : "They haven't agreed to receive offers, so they only get messages about their orders."}
            </p>
          </Card>
          <Card title="Delete customer">
            <p className="text-[13px] text-muted-foreground">
              Do this when a customer asks you to remove their data. Their account and saved addresses are deleted; their past
              orders stay, without their name, phone and street address.
            </p>
            <ConfirmButton
              label="Delete customer"
              confirmLabel="Yes, delete their data"
              description="Their account and saved addresses are deleted for good. Their past orders stay, without their name, phone and street address."
              onConfirm={async () => {
                setDeleteError(null);
                const result = await deleteCustomer(c.id);
                if (result.ok) router.push("/admin/customers");
                else setDeleteError(result.error);
              }}
            />
            {deleteError && (
              <p role="alert" className="text-[14px] text-destructive">
                {deleteError}
              </p>
            )}
          </Card>
        </div>
      </div>
      <SaveBar
        dirty={dirty}
        onDiscard={discard}
        onSave={async () => {
          const result = await saveCustomer(c.id, { notes: c.notes, tags: c.tags });
          if (!result.ok) return result.error;
        }}
      />
    </>
  );
}
