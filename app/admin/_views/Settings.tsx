"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox as CheckboxBase } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PlusIcon } from "../_components/icons";
import { LinkList } from "../_components/LinkList";
import {
  Badge,
  Card,
  Checkbox,
  ConfirmButton,
  MoneyField,
  Notice,
  PageHeader,
  SaveBar,
  Select,
  TextField,
  Toggle,
  useDraft,
} from "../_components/ui";
import { cedis, convert, CURRENCY_NAME, dateTime, money, SYMBOL } from "../_lib/format";
import { GHANA_REGIONS } from "../_lib/seed";
import { saveCurrencies } from "../_lib/content-actions";
import { saveDeliveryZones } from "../_lib/sales-actions";
import { admin, newId, useAdmin } from "../_lib/store";
import type { AdminState, Channel, DeliveryZone, NotificationEvent } from "../_lib/types";

type S = AdminState["settings"];
const back = { href: "/admin/settings", label: "Settings" };

/** Draft of the whole settings object, saved together. */
function useSettingsDraft() {
  const { settings } = useAdmin();
  const d = useDraft(settings);
  const bar = (
    <SaveBar dirty={d.dirty} onDiscard={d.discard} onSave={() => admin.update((s) => ({ ...s, settings: d.draft }))} />
  );
  return { ...d, bar };
}

export function SettingsHub() {
  const { settings } = useAdmin();
  return (
    <>
      <PageHeader title="Settings" />
      <LinkList
        items={[
          { href: "/admin/settings/currencies", title: "Currencies", hint: "Cedis, plus US$, £ and € at your exchange rates" },
          {
            href: "/admin/settings/delivery",
            title: "Delivery",
            hint: "Zones, prices and import duties",
          },
          {
            href: "/admin/settings/payments",
            title: "Payments",
            hint: "Mobile Money, cards and the payment provider",
            aside: settings.payments.provider ? undefined : <Badge tone="action">No provider</Badge>,
          },
          { href: "/admin/settings/notifications", title: "Messages to customers", hint: "What is sent by WhatsApp, SMS and email" },
          { href: "/admin/settings/account", title: "Your account", hint: "Your details, sign-in and staff" },
        ]}
      />
    </>
  );
}

/* ---------- Currencies ---------- */

export function CurrencySettings() {
  // Saved in the database; the shop converts prices with them straight away.
  const { settings } = useAdmin();
  const { draft: s, setDraft, dirty, discard } = useDraft(settings);
  const bar = (
    <SaveBar
      dirty={dirty}
      onDiscard={discard}
      onSave={async () => {
        const result = await saveCurrencies({
          currencies: s.currencies.map((c) => ({ code: c.code, rate: c.rate, roundTo: c.roundTo })),
          bufferPercent: s.bufferPercent,
        });
        if (!result.ok) return result.error;
      }}
    />
  );
  const [example, setExample] = useState<number | null>(1450);
  const setCur = (i: number, patch: Partial<S["currencies"][number]>) =>
    setDraft({ ...s, currencies: s.currencies.map((c, k) => (k === i ? { ...c, ...patch } : c)) });

  return (
    <>
      <PageHeader back={back} title="Currencies" />
      <div className="flex flex-col gap-4 md:gap-6">
        <Card title="Main currency">
          <p className="text-[15px]">
            You set every price in <strong className="font-semibold">Ghana cedis (GH₵)</strong>. Shoppers can switch to US$, £
            or €, and see prices worked out from your rates below.
          </p>
          <p className="text-[13px] text-muted-foreground">
            The currency they see first depends on where they are: Ghana → GH₵, United Kingdom → £, euro countries → €,
            everywhere else → US$.
          </p>
        </Card>

        <Card title="Exchange rates">
          <p className="text-[14px] text-muted-foreground">
            {s.ratesUpdatedAt ? `Last changed ${dateTime(s.ratesUpdatedAt)}.` : "These are sample rates: check them before launch."}{" "}
            Rates don&apos;t update by themselves, so check them now and then against your bank or MoMo rate.
          </p>
          <ul className="flex flex-col gap-3">
            {s.currencies.map((c, i) => (
              <li key={c.code} className="flex flex-col gap-3 rounded-md bg-muted p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[15px] font-semibold">{CURRENCY_NAME[c.code]}</span>
                  <span className="text-[14px] tabular-nums">
                    {money(1, c.code)} = {cedis(c.rate)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <MoneyField
                    label={`Cedis for ${money(1, c.code)}`}
                    value={c.rate}
                    onChange={(v) => setCur(i, { rate: v ?? 0 })}
                  />
                  <Select
                    label="Round prices up to"
                    value={String(c.roundTo)}
                    onChange={(e) => setCur(i, { roundTo: Number(e.target.value) })}
                    options={[1, 5, 10].map((n) => ({ value: String(n), label: `${SYMBOL[c.code]}${n}` }))}
                  />
                </div>
              </li>
            ))}
          </ul>
          <TextField
            label="Safety margin (%)"
            inputMode="decimal"
            value={s.bufferPercent}
            onChange={(e) => setDraft({ ...s, bufferPercent: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })}
            hint="Added to converted prices to cover bank conversion fees and rate changes. 2–3% is usual."
          />
        </Card>

        <Card title="Try a price">
          <MoneyField label="A price in cedis" value={example} onChange={setExample} className="sm:max-w-60" />
          <ul className="grid grid-cols-3 gap-2">
            {s.currencies.map((c) => (
              <li key={c.code} className="flex flex-col gap-0.5 rounded-md border border-border p-3">
                <span className="text-[13px] text-muted-foreground">{c.code}</span>
                <span className="text-[20px] font-semibold tabular-nums">{money(convert(example ?? 0, c, s.bufferPercent), c.code)}</span>
              </li>
            ))}
          </ul>
          <p className="text-[13px] text-muted-foreground">
            At checkout, shoppers abroad also see the amount in cedis, since that&apos;s what the payment provider charges.
          </p>
        </Card>
      </div>
      {bar}
    </>
  );
}

/* ---------- Delivery ---------- */

export function DeliverySettings() {
  // Zones are saved in the database; checkout charges from them straight away.
  const { settings } = useAdmin();
  const { draft: s, setDraft, dirty, discard } = useDraft(settings);
  const bar = (
    <SaveBar
      dirty={dirty}
      onDiscard={discard}
      onSave={async () => {
        const result = await saveDeliveryZones(s.zones);
        if (!result.ok) return result.error;
      }}
    />
  );
  const setZone = (id: string, patch: Partial<DeliveryZone>) =>
    setDraft({ ...s, zones: s.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) });
  const taken = (id: string) => new Set(s.zones.filter((z) => !z.abroad && z.id !== id).flatMap((z) => z.places));
  const missing = GHANA_REGIONS.filter((r) => !s.zones.some((z) => !z.abroad && z.places.includes(r)));

  const add = (abroad: boolean) =>
    setDraft({
      ...s,
      zones: [...s.zones, { id: newId("z-"), name: abroad ? "New zone abroad" : "New zone", abroad, places: [], price: 0, freeOver: null, time: "", dutiesPercent: 0 }],
    });

  const zoneCard = (z: DeliveryZone) => (
    <Card key={z.id} title={z.name || "Unnamed zone"}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" value={z.name} onChange={(e) => setZone(z.id, { name: e.target.value })} />
        <TextField label="Delivery time" value={z.time} onChange={(e) => setZone(z.id, { time: e.target.value })} placeholder="e.g. 2–3 days" />
        <MoneyField label="Price" value={z.price} onChange={(v) => setZone(z.id, { price: v ?? 0 })} />
        <MoneyField
          label="Free over"
          value={z.freeOver}
          onChange={(v) => setZone(z.id, { freeOver: v })}
          hint="Leave empty for no free delivery."
        />
        {z.abroad && (
          <TextField
            label="Import duties (% of the order)"
            inputMode="decimal"
            value={z.dutiesPercent}
            onChange={(e) => setZone(z.id, { dutiesPercent: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })}
            hint="Added to the delivery charge, so the parcel arrives with nothing more to pay."
          />
        )}
      </div>
      {z.abroad ? (
        <TextField
          label="Countries"
          value={z.places.join(", ")}
          onChange={(e) => setZone(z.id, { places: e.target.value.split(",").map((x) => x.trimStart()) })}
          hint="Separate with commas."
        />
      ) : (
        <fieldset>
          <legend className="pb-1 text-sm font-medium">Regions</legend>
          <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
            {GHANA_REGIONS.map((r) => {
              const elsewhere = taken(z.id).has(r);
              return (
                <Checkbox
                  key={r}
                  label={<span className={elsewhere ? "text-muted-foreground/70" : ""}>{r}</span>}
                  checked={z.places.includes(r)}
                  onChange={(on) => setZone(z.id, { places: on ? [...z.places, r] : z.places.filter((x) => x !== r) })}
                />
              );
            })}
          </div>
        </fieldset>
      )}
      <ConfirmButton
        label="Delete zone"
        confirmLabel="Yes, delete it"
        variant="ghost"
        className="self-start"
        description="Customers in this zone can't order until it's in another zone. Nothing changes on the shop until you save."
        onConfirm={() => setDraft({ ...s, zones: s.zones.filter((x) => x.id !== z.id) })}
      />
    </Card>
  );

  return (
    <>
      <PageHeader back={back} title="Delivery" />
      <Notice>
        <strong className="font-semibold">Live:</strong> checkout charges these prices, and only delivers to the regions and
        countries listed here. Saving changes them for shoppers straight away.
      </Notice>
      <div className="flex flex-col gap-4 md:gap-6">
        <h2 className="text-[17px] font-semibold">In Ghana</h2>
        {missing.length > 0 && (
          <p className="-mt-2 text-[14px] text-destructive">Not in any zone yet, so customers there can&apos;t order: {missing.join(", ")}.</p>
        )}
        {s.zones.filter((z) => !z.abroad).map(zoneCard)}
        <Button type="button" variant="outline" className="self-start" onClick={() => add(false)}>
          <PlusIcon />
          Add a zone in Ghana
        </Button>
        <h2 className="pt-2 text-[17px] font-semibold">Abroad</h2>
        {s.zones.filter((z) => z.abroad).map(zoneCard)}
        <Button type="button" variant="outline" className="self-start" onClick={() => add(true)}>
          <PlusIcon />
          Add a zone abroad
        </Button>
      </div>
      {bar}
    </>
  );
}

/* ---------- Payments ---------- */

export function PaymentSettings() {
  const { draft: s, setDraft, bar } = useSettingsDraft();
  const p = s.payments;
  const set = (patch: Partial<S["payments"]>) => setDraft({ ...s, payments: { ...p, ...patch } });
  return (
    <>
      <PageHeader back={back} title="Payments" />
      <div className="flex flex-col gap-4 md:gap-6">
        <Card title="Payment provider">
          <p className="text-[15px]">Takes Mobile Money and card payments on the website and confirms them automatically.</p>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={2}
            aria-label="Payment provider"
            value={p.provider ?? ""}
            // Tapping the chosen one again clears it.
            onValueChange={(v) => set({ provider: (v || null) as typeof p.provider })}
            className="grid w-full items-stretch sm:grid-cols-2"
          >
            {(
              [
                ["paystack", "Paystack", "MoMo on all networks and cards, including from abroad."],
                ["hubtel", "Hubtel", "Strong for local MoMo; SMS from the same account."],
              ] as const
            ).map(([id, name, hint]) => (
              <ToggleGroupItem
                key={id}
                value={id}
                className="h-auto w-full flex-col items-start gap-1 p-4 text-left whitespace-normal data-[state=on]:border-primary data-[state=on]:ring-1 data-[state=on]:ring-primary pointer-fine:h-auto"
              >
                <span className="text-base font-semibold">{name}</span>
                <span className="text-[13px] font-normal text-muted-foreground">{hint}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-[13px] text-muted-foreground">
            {p.provider
              ? "Chosen, not connected. Connecting needs a merchant account in Mottama's name, which can take a few weeks to be approved."
              : "Not chosen yet. You'll need one before launch; apply early, as approval can take a few weeks."}
          </p>
        </Card>
        <Card title="Ways to pay on the website">
          <Toggle label="MTN Mobile Money" checked={p.momoNetworks.mtn} onChange={(v) => set({ momoNetworks: { ...p.momoNetworks, mtn: v } })} />
          <Toggle label="Telecel Cash" checked={p.momoNetworks.telecel} onChange={(v) => set({ momoNetworks: { ...p.momoNetworks, telecel: v } })} />
          <Toggle label="AirtelTigo Money" checked={p.momoNetworks.airteltigo} onChange={(v) => set({ momoNetworks: { ...p.momoNetworks, airteltigo: v } })} />
          <Toggle label="Visa and Mastercard" hint="Mainly for customers abroad." checked={p.cards} onChange={(v) => set({ cards: v })} />
          <p className="text-[13px] text-muted-foreground">Pay on delivery isn&apos;t offered: every order is paid before it&apos;s packed.</p>
        </Card>
        <Card title="Direct MoMo transfers">
          <Toggle
            label="Accept orders paid straight to your MoMo"
            hint="For WhatsApp and Instagram sales. The order waits until you check the payment and mark it paid."
            checked={p.manualMomo.on}
            onChange={(on) => set({ manualMomo: { ...p.manualMomo, on } })}
          />
          {p.manualMomo.on && (
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="MoMo number" type="tel" value={p.manualMomo.number} onChange={(e) => set({ manualMomo: { ...p.manualMomo, number: e.target.value } })} />
              <TextField
                label="Name on the account"
                value={p.manualMomo.name}
                onChange={(e) => set({ manualMomo: { ...p.manualMomo, name: e.target.value } })}
                hint="Customers check this name before they send."
              />
            </div>
          )}
        </Card>
      </div>
      {bar}
    </>
  );
}

/* ---------- Notifications ---------- */

const EVENTS: { id: NotificationEvent; label: string; hint?: string }[] = [
  { id: "signInCode", label: "Sign-in code", hint: "WhatsApp first; SMS or email only if it doesn't arrive." },
  { id: "orderPlaced", label: "Order received" },
  { id: "paymentConfirmed", label: "Payment confirmed" },
  { id: "shipped", label: "Order shipped", hint: "Includes the tracking or waybill number." },
  { id: "delivered", label: "Order delivered" },
  { id: "refunded", label: "Refund made" },
];
const CHANNELS: { id: Channel; label: string }[] = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "sms", label: "SMS" },
  { id: "email", label: "Email" },
];

export function NotificationSettings() {
  const { draft: s, setDraft, bar } = useSettingsDraft();
  const flip = (e: NotificationEvent, c: Channel, v: boolean) =>
    setDraft({ ...s, notifications: { ...s.notifications, [e]: { ...s.notifications[e], [c]: v } } });
  return (
    <>
      <PageHeader back={back} title="Messages to customers" />
      <div className="flex flex-col gap-4 md:gap-6">
        <Card title="About orders">
          <p className="-mt-2 text-[14px] text-muted-foreground">Email only goes to customers who gave an email address.</p>
          <Table className="min-w-[420px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-0">Message</TableHead>
                {CHANNELS.map((c) => (
                  <TableHead key={c.id} className="w-20 text-center">
                    {c.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {EVENTS.map((e) => (
                <TableRow key={e.id}>
                  <TableHead scope="row" className="h-auto py-3 pl-0 whitespace-normal">
                    <span className="block">{e.label}</span>
                    {e.hint && <span className="block text-[13px] font-normal text-muted-foreground">{e.hint}</span>}
                  </TableHead>
                  {CHANNELS.map((c) => (
                    <TableCell key={c.id} className="text-center">
                      <CheckboxBase
                        aria-label={`${e.label} by ${c.label}`}
                        className="align-middle"
                        checked={s.notifications[e.id][c.id]}
                        onCheckedChange={(v) => flip(e.id, c.id, v === true)}
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        <Card title="Offers and cart reminders" aside={<Badge tone="quiet">Later</Badge>}>
          <p className="text-[15px] text-muted-foreground">
            Sent on WhatsApp only to customers who ticked “Send me offers”. Each message has a way to stop them. This comes after
            launch, once WhatsApp has approved the message templates.
          </p>
        </Card>
        <Card title="Alerts for you">
          <Toggle label="New order on WhatsApp" checked={s.ownerAlerts.whatsapp} onChange={(v) => setDraft({ ...s, ownerAlerts: { ...s.ownerAlerts, whatsapp: v } })} />
          <Toggle label="New order by email" checked={s.ownerAlerts.email} onChange={(v) => setDraft({ ...s, ownerAlerts: { ...s.ownerAlerts, email: v } })} />
        </Card>
      </div>
      {bar}
    </>
  );
}

/* ---------- Account ---------- */

export function AccountSettings() {
  const { draft: s, setDraft, bar } = useSettingsDraft();
  const o = s.owner;
  const set = (patch: Partial<S["owner"]>) => setDraft({ ...s, owner: { ...o, ...patch } });
  return (
    <>
      <PageHeader back={back} title="Your account" />
      <div className="flex flex-col gap-4 md:gap-6">
        <Card title="Your details">
          <TextField label="Name" value={o.name} onChange={(e) => set({ name: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Email" type="email" value={o.email} onChange={(e) => set({ email: e.target.value })} hint="Sign-in codes can come here." />
            <TextField label="WhatsApp number" type="tel" value={o.phone} onChange={(e) => set({ phone: e.target.value })} hint="Sign-in codes and new-order alerts." />
          </div>
        </Card>
        <Card title="Staff" aside={<Badge tone="quiet">Later</Badge>}>
          <p className="text-[15px] text-muted-foreground">
            For now you&apos;re the only person with access, as the owner. When helpers join, you&apos;ll invite them here and choose
            what each can do: orders only, products, or content.
          </p>
        </Card>
        <Card title="Preview data">
          <p className="text-[15px] text-muted-foreground">
            Payment, message and account settings are still samples kept in this browser. This puts them back as they were.
            Products, orders, customers and content aren&apos;t touched.
          </p>
          <ConfirmButton
            label="Reset preview"
            confirmLabel="Yes, reset them"
            description="Your payment, message and account settings go back to the samples. Everything else stays as it is."
            onConfirm={() => admin.reset()}
          />
        </Card>
      </div>
      {bar}
    </>
  );
}
