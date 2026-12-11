"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { CloseIcon, DownIcon, ExternalIcon, PlusIcon, UpIcon } from "../_components/icons";
import { LinkList } from "../_components/LinkList";
import {
  Badge,
  btn,
  Card,
  Chips,
  inputClass,
  PageHeader,
  SaveBar,
  Select,
  TextArea,
  TextField,
  Toggle,
  useDraft,
} from "../_components/ui";
import { longDate } from "../_lib/format";
import { getHomePhotoUploadLink, saveHome, savePolicy, saveSite, saveSizeCharts, saveStory } from "../_lib/content-actions";
import { useAdmin } from "../_lib/store";
import type { AdminState, ChartRow, PolicySection } from "../_lib/types";

const back = { href: "/admin/content", label: "Content" };

/** Swap two items in a list (for the up/down buttons). */
function swap<T>(list: T[], i: number, j: number) {
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function MoveButtons({ i, length, onMove, onRemove, name }: { i: number; length: number; onMove: (to: number) => void; onRemove?: () => void; name: string }) {
  return (
    <div className="flex">
      <button type="button" className={btn.icon} disabled={i === 0} onClick={() => onMove(i - 1)} aria-label={`Move ${name} up`}>
        <UpIcon className="size-5" />
      </button>
      <button type="button" className={btn.icon} disabled={i === length - 1} onClick={() => onMove(i + 1)} aria-label={`Move ${name} down`}>
        <DownIcon className="size-5" />
      </button>
      {onRemove && (
        <button type="button" className={`${btn.icon} text-sale`} onClick={onRemove} aria-label={`Remove ${name}`}>
          <CloseIcon className="size-5" />
        </button>
      )}
    </div>
  );
}

export function ContentHub() {
  const { story, sizeCharts, site } = useAdmin();
  const emptyStory = [story.nameMeaning, story.groupName, story.groupLocation, story.groupMembers, story.groupSince, story.founderName].filter((v) => !v).length;
  return (
    <>
      <PageHeader title="Content" />
      <LinkList
        items={[
          {
            href: "/admin/content/policies",
            title: "Policies",
            hint: "Shipping, returns, cancellation, payment, privacy, terms",
            aside: <Badge tone="action">Check before launch</Badge>,
          },
          {
            href: "/admin/content/size-charts",
            title: "Size charts",
            hint: "Women's and men's measurements, and how to measure",
            aside: sizeCharts.men.rows.length === 0 ? <Badge tone="action">Men&apos;s is empty</Badge> : undefined,
          },
          { href: "/admin/content/home", title: "Home page", hint: "Big photo, sections, perks" },
          {
            href: "/admin/content/story",
            title: "Story pages",
            hint: "Our story, The cloth, Meet the weavers",
            aside: emptyStory ? <Badge tone="quiet">{emptyStory} empty</Badge> : undefined,
          },
          {
            href: "/admin/content/site",
            title: "Contact and social",
            hint: "Email, phone, WhatsApp, social links, announcement bar",
            aside: site.email.endsWith(".example") ? <Badge tone="action">Placeholder email</Badge> : undefined,
          },
        ]}
      />
    </>
  );
}

/* ---------- Policies ---------- */

export function PoliciesEditor() {
  const { policies } = useAdmin();
  const [slug, setSlug] = useState(policies[0]?.slug ?? "");
  const policy = policies.find((p) => p.slug === slug) ?? policies[0];
  return (
    <>
      <PageHeader back={back} title="Policies" />
      <div className="mb-4 rounded-[2px] border border-black bg-white p-4 text-[15px] leading-relaxed">
        <strong className="font-semibold">Check these before launch.</strong> The sample wording promises things the shop
        doesn&apos;t do yet, such as card payment by PayPal, a FIRST50 code, 60-day returns and free shipping over $50.
      </div>
      <Select
        label="Page"
        className="mb-4 md:max-w-sm"
        value={policy.slug}
        onChange={(e) => setSlug(e.target.value)}
        options={policies.map((p) => ({ value: p.slug, label: p.title }))}
      />
      <PolicyForm key={policy.slug} slug={policy.slug} />
    </>
  );
}

function PolicyForm({ slug }: { slug: string }) {
  const { policies } = useAdmin();
  const source = policies.find((p) => p.slug === slug)!;
  const { draft: p, setDraft, dirty, discard } = useDraft(source);
  const setSection = (i: number, patch: Partial<PolicySection>) =>
    setDraft({ ...p, sections: p.sections.map((s, k) => (k === i ? { ...s, ...patch } : s)) });

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Card
        title="Page"
        aside={
          <Link href={`/${p.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm underline underline-offset-4">
            View on shop <ExternalIcon className="size-4" />
          </Link>
        }
      >
        <TextField label="Title" value={p.title} onChange={(e) => setDraft({ ...p, title: e.target.value })} />
        <TextArea label="Introduction" rows={2} value={p.intro} onChange={(e) => setDraft({ ...p, intro: e.target.value })} />
        <p className="text-[13px] text-muted">Last changed {longDate(p.updatedAt)}.</p>
      </Card>
      {p.sections.map((s, i) => (
        <Card
          key={i}
          title={s.heading || `Section ${i + 1}`}
          aside={
            <MoveButtons
              i={i}
              length={p.sections.length}
              name={s.heading || `section ${i + 1}`}
              onMove={(to) => setDraft({ ...p, sections: swap(p.sections, i, to) })}
              onRemove={() => setDraft({ ...p, sections: p.sections.filter((_, k) => k !== i) })}
            />
          }
        >
          <TextField label="Heading" value={s.heading} onChange={(e) => setSection(i, { heading: e.target.value })} />
          <TextArea
            label="Text"
            rows={4}
            hint="Leave an empty line between paragraphs."
            value={s.paragraphs.join("\n\n")}
            onChange={(e) => setSection(i, { paragraphs: e.target.value.split(/\n\s*\n/) })}
          />
          <TextArea
            label="Bullet points"
            rows={3}
            hint="Optional. One point per line."
            value={s.list.join("\n")}
            onChange={(e) => setSection(i, { list: e.target.value.split("\n") })}
          />
        </Card>
      ))}
      <button
        type="button"
        className={`${btn.secondary} self-start`}
        onClick={() => setDraft({ ...p, sections: [...p.sections, { heading: "", paragraphs: [], list: [] }] })}
      >
        <PlusIcon className="size-5" />
        Add a section
      </button>
      <SaveBar
        dirty={dirty}
        onDiscard={discard}
        saveLabel="Publish changes"
        onSave={async () => {
          const result = await savePolicy(p);
          if (!result.ok) return result.error;
        }}
      />
    </div>
  );
}

/* ---------- Size charts ---------- */

const cm = (inches: number) => Math.round(inches * 2.54);

export function SizeChartsEditor() {
  const { sizeCharts } = useAdmin();
  const { draft, setDraft, dirty, discard } = useDraft(sizeCharts);
  const [which, setWhich] = useState<"women" | "men">("women");
  const rows = draft[which].rows;
  const tips = draft[which].tips;
  const setRows = (next: ChartRow[]) => setDraft({ ...draft, [which]: { ...draft[which], rows: next } });
  const setTips = (next: typeof tips) => setDraft({ ...draft, [which]: { ...draft[which], tips: next } });
  const setRow = (i: number, patch: Partial<ChartRow>) => setRows(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const num = (v: string) => Number(v.replace(/[^\d.]/g, "")) || 0;

  return (
    <>
      <PageHeader back={back} title="Size charts" />
      <div className="flex flex-col gap-4 md:gap-6">
        <Chips
          label="Chart"
          value={which}
          onChange={setWhich}
          options={[
            { value: "women", label: "Women", count: draft.women.rows.length },
            { value: "men", label: "Men", count: draft.men.rows.length },
          ]}
        />
        <Card title={which === "women" ? "Women's sizes" : "Men's sizes"} aside={<span className="text-[13px] text-muted">Body measurements in inches; cm are worked out</span>}>
          {rows.length === 0 && (
            <p className="text-[15px] text-muted">
              No sizes yet. Add one row per size, e.g. S, M, L, with chest, waist and hips measurements.
            </p>
          )}
          <ol className="flex flex-col gap-3">
            {rows.map((r, i) => (
              <li key={i} className="flex flex-col gap-3 rounded-[2px] bg-surface p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold">
                    {r.label || "New size"} {r.uk && <span className="font-normal text-muted">· {r.uk}</span>}
                  </span>
                  <MoveButtons
                    i={i}
                    length={rows.length}
                    name={r.label || "this size"}
                    onMove={(to) => setRows(swap(rows, i, to))}
                    onRemove={() => setRows(rows.filter((_, k) => k !== i))}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <TextField label="Name" value={r.label} onChange={(e) => setRow(i, { label: e.target.value })} />
                  <TextField label="UK" value={r.uk} onChange={(e) => setRow(i, { uk: e.target.value })} />
                  <TextField label="US" value={r.us} onChange={(e) => setRow(i, { us: e.target.value })} />
                  {(["bust", "waist", "hips"] as const).map((k) => (
                    <TextField
                      key={k}
                      label={k === "bust" ? (which === "men" ? "Chest" : "Bust") : k === "waist" ? "Waist" : "Hips"}
                      inputMode="decimal"
                      value={r[k] || ""}
                      onChange={(e) => setRow(i, { [k]: num(e.target.value) })}
                      hint={r[k] ? `${cm(r[k])} cm` : undefined}
                    />
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className={`${btn.secondary} self-start`}
            onClick={() => setRows([...rows, { label: "", uk: "", us: "", bust: 0, waist: 0, hips: 0 }])}
          >
            <PlusIcon className="size-5" />
            Add a size
          </button>
        </Card>
        <Card title="How to measure" aside={<span className="text-[13px] text-muted">For the {which === "women" ? "women's" : "men's"} chart</span>}>
          {tips.map((t, i) => (
            <div key={i} className="grid items-end gap-2 sm:grid-cols-[160px_1fr_auto]">
              <TextField label="Measurement" value={t.name} onChange={(e) => setTips(tips.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
              <TextField label="How" value={t.how} onChange={(e) => setTips(tips.map((x, k) => (k === i ? { ...x, how: e.target.value } : x)))} />
              <MoveButtons
                i={i}
                length={tips.length}
                name={t.name || "this tip"}
                onMove={(to) => setTips(swap(tips, i, to))}
                onRemove={() => setTips(tips.filter((_, k) => k !== i))}
              />
            </div>
          ))}
          <button type="button" className={`${btn.secondary} self-start`} onClick={() => setTips([...tips, { name: "", how: "" }])}>
            <PlusIcon className="size-5" />
            Add a tip
          </button>
        </Card>
      </div>
      <SaveBar
        dirty={dirty}
        onDiscard={discard}
        saveLabel="Publish changes"
        onSave={async () => {
          const result = await saveSizeCharts(draft);
          if (!result.ok) return result.error;
        }}
      />
    </>
  );
}

/* ---------- Home page ---------- */

export function HomeEditor() {
  const { home } = useAdmin();
  const { draft: h, setDraft, dirty, discard } = useDraft(home);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const set = <K extends keyof AdminState["home"]>(k: K, v: AdminState["home"][K]) => setDraft({ ...h, [k]: v });

  // Straight to photo storage; the shop only shows it once the page is published.
  const upload = async (file: File) => {
    setPhotoError("");
    setUploading(true);
    try {
      const link = await getHomePhotoUploadLink(file.type, file.size);
      if (!link.ok) return setPhotoError(link.error);
      const put = await fetch(link.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!put.ok) throw new Error(String(put.status));
      setDraft((d) => ({ ...d, heroImage: link.url }));
    } catch {
      setPhotoError("Couldn't upload the photo. Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <PageHeader back={back} title="Home page" />
      <div className="flex flex-col gap-4 md:gap-6">
        <Card title="Big photo">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[2px] bg-surface md:aspect-[2.3/1]">
            <Image src={h.heroImage} alt={h.heroAlt} fill sizes="(min-width: 1024px) 800px, 100vw" className="object-cover" />
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
              e.target.value = "";
            }}
          />
          <button type="button" className={`${btn.secondary} self-start`} disabled={uploading} onClick={() => fileRef.current?.click()}>
            {uploading ? "Uploading…" : "Change photo"}
          </button>
          {photoError && (
            <p role="alert" className="text-sm text-sale">
              {photoError}
            </p>
          )}
          <TextArea
            label="Describe the photo"
            rows={2}
            value={h.heroAlt}
            onChange={(e) => set("heroAlt", e.target.value)}
            hint="Read aloud to people who can't see it, and used by Google."
          />
        </Card>
        <Card title="Sections" aside={<span className="text-[13px] text-muted">Top to bottom</span>}>
          <ol className="-my-1 flex flex-col divide-y divide-black/10">
            {h.sections.map((s, i) => (
              <li key={s.id} className="flex items-center gap-3 py-2">
                <div className="flex-1">
                  <Toggle label={s.label} checked={s.visible} onChange={(v) => set("sections", h.sections.map((x) => (x.id === s.id ? { ...x, visible: v } : x)))} />
                </div>
                <MoveButtons i={i} length={h.sections.length} name={s.label} onMove={(to) => set("sections", swap(h.sections, i, to))} />
              </li>
            ))}
          </ol>
          <TextField
            label="Label beside “New collection”"
            value={h.newCollectionLabel}
            onChange={(e) => set("newCollectionLabel", e.target.value)}
            hint="e.g. SOON, or the launch date. Leave empty for none."
          />
        </Card>
        <Card title="Perks">
          <p className="-mt-2 text-[14px] text-muted">
            The four promises above the footer on most pages. Only promise what you do: the samples mention free delivery,
            money back and 24/7 support. Leave a perk empty to hide it.
          </p>
          {h.perks.map((pk, i) => (
            <div key={i} className="grid gap-2 border-b border-black/10 pb-4 last:border-0 last:pb-0 sm:grid-cols-[220px_1fr]">
              <TextField label={`Perk ${i + 1}`} value={pk.title} onChange={(e) => set("perks", h.perks.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)))} />
              <TextField label="Short line" value={pk.body} onChange={(e) => set("perks", h.perks.map((x, k) => (k === i ? { ...x, body: e.target.value } : x)))} />
            </div>
          ))}
        </Card>
      </div>
      <SaveBar
        dirty={dirty}
        onDiscard={discard}
        saveLabel="Publish changes"
        extra={uploading ? <span className="text-sm text-muted">Wait for the photo to upload</span> : undefined}
        onSave={async () => {
          if (uploading) return "Wait for the photo to finish uploading.";
          const result = await saveHome(h);
          if (!result.ok) return result.error;
        }}
      />
    </>
  );
}

/* ---------- Story pages ---------- */

export function StoryEditor() {
  const { story } = useAdmin();
  const { draft: s, setDraft, dirty, discard } = useDraft(story);
  const f = (k: keyof Omit<AdminState["story"], "commitments">) => ({
    value: s[k],
    onChange: (e: { target: { value: string } }) => setDraft({ ...s, [k]: e.target.value }),
  });
  return (
    <>
      <PageHeader back={back} title="Story pages" />
      <p className="-mt-2 mb-5 max-w-xl text-[15px] text-muted">
        Used on Our story, The cloth and Meet the weavers. Anything left empty is hidden on the shop.
      </p>
      <div className="flex flex-col gap-4 md:gap-6">
        <Card title="The name">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Original spelling" {...f("nameOrigin")} />
            <TextField label="What it means" placeholder="e.g. the weaver's cloth" {...f("nameMeaning")} />
          </div>
        </Card>
        <Card title="The weaving group">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Group name" placeholder="e.g. Tiyumtaba Women Weavers" {...f("groupName")} />
            <TextField label="Where" placeholder="e.g. Sagnarigu, Northern Region" {...f("groupLocation")} />
            <TextField label="How many women weave with you" inputMode="numeric" {...f("groupMembers")} />
            <TextField label="Working together since" placeholder="e.g. 2019" inputMode="numeric" {...f("groupSince")} />
          </div>
        </Card>
        <Card title="Founder">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Name" {...f("founderName")} />
            <TextField label="Role" {...f("founderRole")} />
          </div>
          <TextArea label="Your story" rows={6} hint="Leave an empty line between paragraphs." {...f("founderStory")} />
        </Card>
        <Card title="Commitments">
          <p className="-mt-2 text-[14px] text-muted">Keep only the ones you can stand behind.</p>
          {s.commitments.map((c, i) => (
            <div key={i} className="flex flex-col gap-2 border-b border-black/10 pb-4">
              <div className="flex items-end gap-2">
                <TextField
                  label={`Commitment ${i + 1}`}
                  className="flex-1"
                  value={c.title}
                  onChange={(e) => setDraft({ ...s, commitments: s.commitments.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)) })}
                />
                <MoveButtons
                  i={i}
                  length={s.commitments.length}
                  name={c.title || "this commitment"}
                  onMove={(to) => setDraft({ ...s, commitments: swap(s.commitments, i, to) })}
                  onRemove={() => setDraft({ ...s, commitments: s.commitments.filter((_, k) => k !== i) })}
                />
              </div>
              <textarea
                aria-label={`Commitment ${i + 1} text`}
                rows={2}
                className={`${inputClass} h-auto py-2.5 leading-relaxed`}
                value={c.body}
                onChange={(e) => setDraft({ ...s, commitments: s.commitments.map((x, k) => (k === i ? { ...x, body: e.target.value } : x)) })}
              />
            </div>
          ))}
          <button type="button" className={`${btn.secondary} self-start`} onClick={() => setDraft({ ...s, commitments: [...s.commitments, { title: "", body: "" }] })}>
            <PlusIcon className="size-5" />
            Add a commitment
          </button>
        </Card>
      </div>
      <SaveBar
        dirty={dirty}
        onDiscard={discard}
        saveLabel="Publish changes"
        onSave={async () => {
          const result = await saveStory(s);
          if (!result.ok) return result.error;
        }}
      />
    </>
  );
}

/* ---------- Contact and social ---------- */

export function SiteEditor() {
  const { site } = useAdmin();
  const { draft: s, setDraft, dirty, discard } = useDraft(site);
  return (
    <>
      <PageHeader back={back} title="Contact and social" />
      <div className="flex flex-col gap-4 md:gap-6">
        <Card title="How customers reach you">
          <TextField
            label="Customer service email"
            type="email"
            value={s.email}
            onChange={(e) => setDraft({ ...s, email: e.target.value })}
            hint={s.email.endsWith(".example") ? "This is still the placeholder address. Replace it before launch." : undefined}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Phone" type="tel" value={s.phone} onChange={(e) => setDraft({ ...s, phone: e.target.value })} placeholder="+233 …" />
            <TextField
              label="WhatsApp number"
              type="tel"
              value={s.whatsapp}
              onChange={(e) => setDraft({ ...s, whatsapp: e.target.value })}
              placeholder="+233 …"
              hint="Shown as a chat button on the contact page."
            />
          </div>
        </Card>
        <Card title="Announcement bar">
          <Toggle
            label="Show a line at the top of every page"
            checked={s.announcement.on}
            onChange={(on) => setDraft({ ...s, announcement: { ...s.announcement, on } })}
          />
          {s.announcement.on && (
            <TextField
              label="Text"
              value={s.announcement.text}
              onChange={(e) => setDraft({ ...s, announcement: { ...s.announcement, text: e.target.value } })}
              placeholder="e.g. Free delivery in Tamale this week"
            />
          )}
        </Card>
        <Card title="Social links" aside={<span className="text-[13px] text-muted">Empty ones are hidden</span>}>
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(s.socials) as (keyof typeof s.socials)[]).map((k) => (
              <TextField
                key={k}
                label={{ facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", x: "X", youtube: "YouTube" }[k]}
                type="url"
                placeholder="https://"
                value={s.socials[k]}
                onChange={(e) => setDraft({ ...s, socials: { ...s.socials, [k]: e.target.value } })}
              />
            ))}
          </div>
        </Card>
      </div>
      <SaveBar
        dirty={dirty}
        onDiscard={discard}
        saveLabel="Publish changes"
        onSave={async () => {
          const result = await saveSite(s);
          if (!result.ok) return result.error;
        }}
      />
    </>
  );
}
