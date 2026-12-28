"use client";

import { useContext, useState } from "react";
import type { OrderEmail } from "../../lib/content-types";
import { Button } from "@/components/ui/button";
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
import { CatalogContext } from "../_lib/catalog-context";
import { saveCurrencies, saveMessages } from "../_lib/content-actions";
import { saveDeliveryZones } from "../_lib/sales-actions";
import { inviteAdmin, listAdminInvitations, retryAdminInvitationDelivery, revokeAdminInvitation } from "../_lib/invitation-actions";
import { admin, newId, useAdmin } from "../_lib/store";
import type { AdminState, DeliveryZone } from "../_lib/types";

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
          { href: "/admin/settings/notifications", title: "Messages to customers", hint: "Which emails are sent about orders" },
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

const EMAILS: { id: OrderEmail; label: string; hint?: string }[] = [
  { id: "orderPlaced", label: "Order received", hint: "Only for orders placed on the website." },
  { id: "paymentConfirmed", label: "Payment confirmed", hint: "When you mark an order as paid." },
  { id: "shipped", label: "Order shipped", hint: "Includes the tracking or waybill number." },
  { id: "delivered", label: "Order delivered" },
  { id: "refunded", label: "Refund made" },
  { id: "cancelled", label: "Order cancelled" },
];

export function NotificationSettings() {
  // Saved in the database; the next email follows them straight away.
  const { settings, site } = useAdmin();
  const ready = useContext(CatalogContext)?.emailReady ?? false;
  const { draft: m, setDraft, dirty, discard } = useDraft(settings.messages);
  const placeholder = site.email.endsWith(".example");
  return (
    <>
      <PageHeader back={back} title="Messages to customers" />
      {!ready && (
        <Notice>
          <strong className="font-semibold">Email isn&apos;t connected yet</strong>, so nothing below is sent. It needs the
          Hostinger token and mailbox ID in the site&apos;s settings.
        </Notice>
      )}
      <div className="flex flex-col gap-4 md:gap-6">
        <Card title="Emails about orders">
          <p className="-mt-2 text-[14px] text-muted-foreground">Sent to customers who have an account or gave an email address.</p>
          {EMAILS.map((e) => (
            <Toggle
              key={e.id}
              label={e.label}
              hint={e.hint}
              checked={m.email[e.id]}
              onChange={(on) => setDraft({ ...m, email: { ...m.email, [e.id]: on } })}
            />
          ))}
          <p className="text-[13px] text-muted-foreground">
            Emails for confirming an address and resetting a password are always sent.
          </p>
        </Card>
        <Card title="Alerts for you">
          <Toggle
            label="New website order by email"
            hint={
              placeholder
                ? "Add your real email address first, under Content → Contact and social."
                : `Goes to ${site.email}, the address in Content → Contact and social.`
            }
            checked={m.ownerNewOrder}
            onChange={(on) => setDraft({ ...m, ownerNewOrder: on })}
          />
        </Card>
        <Card title="WhatsApp, SMS and offers" aside={<Badge tone="quiet">Later</Badge>}>
          <p className="text-[15px] text-muted-foreground">
            Order updates by WhatsApp and SMS, and offers to customers who ticked “Send me offers”, aren&apos;t connected yet.
          </p>
        </Card>
      </div>
      <SaveBar
        dirty={dirty}
        onDiscard={discard}
        onSave={async () => {
          const result = await saveMessages(m);
          if (!result.ok) return result.error;
        }}
      />
    </>
  );
}

/* ---------- Account ---------- */

export function AccountSettings({
  initialInvitations = [],
  canManageInvitations = false,
}: {
  initialInvitations?: Awaited<ReturnType<typeof listAdminInvitations>>;
  canManageInvitations?: boolean;
}) {
  const { draft: s, setDraft, bar } = useSettingsDraft();
  const o = s.owner;
  const set = (patch: Partial<S["owner"]>) => setDraft({ ...s, owner: { ...o, ...patch } });
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState<"staff" | "owner">("staff");
  const [inviteError, setInviteError] = useState("");
  const [invitePending, setInvitePending] = useState(false);
  const [retryingInvitationId, setRetryingInvitationId] = useState("");
  const [invitations, setInvitations] = useState(initialInvitations);
  const refreshInvitations = async () => setInvitations(await listAdminInvitations());
  async function sendInvite() {
    setInvitePending(true);
    setInviteError("");
    try {
      let result;
      try {
        result = await inviteAdmin({ name: staffName, email: staffEmail, role: staffRole });
      } catch {
        setInviteError("The invitation could not be sent. Try again.");
        return;
      }
      if (!result.ok) {
        setInviteError(result.error);
        return;
      }
      setStaffName("");
      setStaffEmail("");
      if (!result.delivered) setInviteError("Invitation saved, but email delivery failed. Retry it below.");
      try {
        await refreshInvitations();
      } catch {
        setInviteError(
          result.delivered
            ? "Invitation sent, but the list could not be refreshed. Refresh the page."
            : "Invitation saved, but delivery failed and the list could not be refreshed. Refresh the page to retry.",
        );
      }
    } finally {
      setInvitePending(false);
    }
  }
  async function revokeInvite(id: string) {
    setInviteError("");
    let result;
    try {
      result = await revokeAdminInvitation(id);
    } catch {
      setInviteError("The invitation could not be revoked. Try again.");
      return;
    }
    if (!result.ok) {
      setInviteError(`The invitation could not be revoked: ${result.error}`);
      return;
    }
    try {
      await refreshInvitations();
    } catch {
      setInviteError("Invitation revoked, but the list could not be refreshed. Refresh the page.");
    }
  }
  async function retryInvite(id: string) {
    setRetryingInvitationId(id);
    setInviteError("");
    try {
      const result = await retryAdminInvitationDelivery(id);
      if (!result.ok) {
        setInviteError(result.error);
        return;
      }
      if (!result.delivered) setInviteError("Email delivery failed again. The invitation remains available to retry.");
      try {
        await refreshInvitations();
      } catch {
        setInviteError(
          result.delivered
            ? "Invitation email sent, but the list could not be refreshed. Refresh the page."
            : "Email delivery failed and the list could not be refreshed. Refresh the page to retry.",
        );
      }
    } catch {
      setInviteError("The delivery retry could not be completed. Try again.");
    } finally {
      setRetryingInvitationId("");
    }
  }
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
        {canManageInvitations && <Card title="Staff and owners">
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_140px_auto] sm:items-end">
            <TextField label="Name" value={staffName} onChange={(e) => setStaffName(e.target.value)} disabled={invitePending} />
            <TextField label="Email" type="email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} disabled={invitePending} />
            <Select
              label="Role"
              value={staffRole}
              onChange={(e) => setStaffRole(e.target.value as "staff" | "owner")}
              options={[{ value: "staff", label: "Staff" }, { value: "owner", label: "Owner" }]}
            />
            <Button type="button" onClick={sendInvite} disabled={invitePending || !staffName || !staffEmail}>
              {invitePending ? "Sending..." : "Send invite"}
            </Button>
          </div>
          {inviteError && <p className="mt-3 text-sm text-red-600">{inviteError}</p>}
          {invitations.length > 0 && (
            <div className="mt-5 divide-y border-t">
              {invitations.map((invitation) => (
                <div key={invitation.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium">{invitation.name} <span className="text-muted-foreground">({invitation.email})</span></p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {invitation.role} · {invitation.status}
                      {!invitation.deliveryJobId
                        ? " · delivery status unavailable"
                        : invitation.deliveredAt
                          ? " · email sent"
                          : invitation.claimedUntil
                            ? " · delivery in progress"
                            : " · email not sent"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {invitation.canRetry && (
                      <Button type="button" variant="outline" disabled={retryingInvitationId === invitation.id} onClick={() => retryInvite(invitation.id)}>
                        {retryingInvitationId === invitation.id ? "Sending..." : "Retry email"}
                      </Button>
                    )}
                    {invitation.status === "pending" && (
                      <Button type="button" variant="outline" onClick={() => revokeInvite(invitation.id)}>Revoke</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>}
        <Card title="Preview data">
          <p className="text-[15px] text-muted-foreground">
            Payment and account settings are still samples kept in this browser. This puts them back as they were.
            Products, orders, customers, content and messages aren&apos;t touched.
          </p>
          <ConfirmButton
            label="Reset preview"
            confirmLabel="Yes, reset them"
            description="Your payment and account settings go back to the samples. Everything else stays as it is."
            onConfirm={() => admin.reset()}
          />
        </Card>
      </div>
      {bar}
    </>
  );
}
