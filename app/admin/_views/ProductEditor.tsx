"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { defaultCare } from "../../data/products";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CloseIcon, ExternalIcon, PhotoIcon, PlusIcon, UpIcon, DownIcon } from "../_components/icons";
import {
  Badge,
  Card,
  Checkbox,
  Choices,
  chosenClass,
  ConfirmButton,
  Empty,
  MoneyField,
  PageHeader,
  SaveBar,
  Select,
  TextArea,
  TextField,
  Thumb,
  Toggle,
  useDraft,
} from "../_components/ui";
import { convert, money } from "../_lib/format";
import { getPhotoUploadLink, saveProduct } from "../_lib/catalog-actions";
import { useAdmin } from "../_lib/store";
import type { AdminProduct } from "../_lib/types";

const MEN_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");

const blank = (): AdminProduct => ({
  id: "",
  slug: "",
  name: "",
  status: "draft",
  category: "",
  gender: "women",
  description: "",
  fitNote: "",
  photos: [],
  price: 0,
  salePrice: null,
  sizes: [],
  sizeChart: "women",
  trackStock: true,
  stock: 0,
  lowStockAt: 2,
  soldOut: false,
  collectionIds: [],
  care: null,
  faqs: [],
  seoTitle: "",
  seoDescription: "",
  updatedAt: "",
});

/** /admin/products/[id]: the id is only known in the browser. */
export function ProductEditorRoute() {
  const { id } = useParams<{ id: string }>();
  return <ProductEditor id={id} />;
}

export function ProductEditor({ id }: { id: string | null }) {
  const { products } = useAdmin();
  const existing = id ? products.find((p) => p.id === id) : undefined;
  if (id && !existing)
    return (
      <>
        <PageHeader title="Product not found" back={{ href: "/admin/products", label: "Products" }} />
        <Empty title="This product doesn't exist">It may have been removed. Go back to the product list.</Empty>
      </>
    );
  return <Editor key={id ?? "new"} source={existing ?? null} />;
}

function Editor({ source }: { source: AdminProduct | null }) {
  const router = useRouter();
  const { collections, sizeCharts, settings, products } = useAdmin();
  const [fresh] = useState(blank);
  const { draft: p, setDraft, dirty, discard } = useDraft(source ?? fresh);
  const set = <K extends keyof AdminProduct>(k: K, v: AdminProduct[K]) => setDraft({ ...p, [k]: v });
  const fileRef = useRef<HTMLInputElement>(null);
  const [newSize, setNewSize] = useState("");
  const isNew = !source;

  const chartSizes =
    p.sizeChart === "women"
      ? [...new Set(sizeCharts.women.rows.map((r) => r.uk))]
      : p.sizeChart === "men"
        ? sizeCharts.men.rows.length
          ? [...new Set(sizeCharts.men.rows.map((r) => r.uk || r.label).filter(Boolean))]
          : MEN_SIZES
        : ["One size"];
  const sizeOptions = [...new Set([...chartSizes, ...p.sizes])];

  const problems = [
    !p.name.trim() && "Add a name.",
    !p.price && "Add a price.",
    p.salePrice !== null && p.salePrice >= p.price && "The sale price must be lower than the regular price.",
    p.status === "live" && p.photos.length === 0 && "Add at least one photo before putting it on the shop.",
    p.status === "live" && p.sizes.length === 0 && "Choose at least one size before putting it on the shop.",
  ].filter(Boolean) as string[];

  const save = async () => {
    if (problems.length) return;
    const slug = p.slug || slugify(p.name);
    const result = await saveProduct({ ...p, slug });
    if (!result.ok) return result.error;
    if (isNew) router.replace(`/admin/products/${result.id}`);
  };

  // Each photo goes straight from this device to photo storage (Cloudflare R2).
  const [uploading, setUploading] = useState(0);
  const [photoError, setPhotoError] = useState("");
  const addPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    setPhotoError("");
    setUploading((n) => n + files.length);
    const added: AdminProduct["photos"] = [];
    for (const file of files) {
      try {
        const link = await getPhotoUploadLink(file.type, file.size);
        if (!link.ok) {
          setPhotoError(`${file.name}: ${link.error}`);
          continue;
        }
        let put: Response;
        try {
          put = await fetch(link.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
        } catch {
          setPhotoError(
            `${file.name}: couldn't reach photo storage. Check your connection and make sure the R2 bucket allows PUT from this site's origin with the Content-Type header.`,
          );
          continue;
        }
        if (!put.ok) {
          setPhotoError(`${file.name}: photo storage rejected the upload (HTTP ${put.status}).`);
          continue;
        }
        added.push({ src: link.url, alt: p.name });
      } catch (error) {
        console.error("Product photo upload failed", error);
        setPhotoError(`${file.name}: couldn't prepare the upload. Check storage settings and try again.`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (added.length) setDraft((d) => ({ ...d, photos: [...d.photos, ...added] }));
  };
  const movePhoto = (i: number, by: number) => {
    const next = [...p.photos];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    set("photos", next);
  };

  const effective = p.salePrice ?? p.price;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={isNew ? "New product" : p.name || "Untitled product"}
        actions={
          !isNew &&
          p.status === "live" && (
            <Link href={`/products/${p.slug}`} target="_blank" className={buttonVariants({ variant: "outline" })}>
              View on shop
              <ExternalIcon className="size-4" />
            </Link>
          )
        }
      />

      <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4 md:gap-6">
          <Card title="Photos" aside={<span className="text-[13px] text-muted-foreground">The first photo is the main one</span>}>
            {p.photos.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {p.photos.map((ph, i) => (
                  <li key={ph.src + i} className="flex flex-col gap-2">
                    <div className="relative">
                      <Thumb src={ph.src} alt={ph.alt} size="fill" />
                      {i === 0 && (
                        <span className="absolute top-2 left-2">
                          <Badge>Main</Badge>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={i === 0}
                        onClick={() => movePhoto(i, -1)}
                        aria-label={`Move photo ${i + 1} earlier`}
                      >
                        <UpIcon className="size-5 -rotate-90" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={i === p.photos.length - 1}
                        onClick={() => movePhoto(i, 1)}
                        aria-label={`Move photo ${i + 1} later`}
                      >
                        <DownIcon className="size-5 -rotate-90" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => set("photos", p.photos.filter((_, k) => k !== i))}
                        aria-label={`Remove photo ${i + 1}`}
                      >
                        <CloseIcon />
                      </Button>
                    </div>
                    <Input
                      aria-label={`Description of photo ${i + 1}, for people who can't see it`}
                      placeholder="Describe the photo"
                      value={ph.alt}
                      onChange={(e) => set("photos", p.photos.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))}
                    />
                  </li>
                ))}
              </ul>
            )}
            {photoError && (
              <p role="alert" className="text-[14px] text-destructive">
                {photoError}
              </p>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" onChange={addPhotos} tabIndex={-1} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-black/25 px-4 py-5 text-center transition-colors hover:border-black"
            >
              <PhotoIcon className="size-6" />
              <span className="text-[15px] font-medium">{uploading ? `Uploading ${uploading}…` : "Add photos"}</span>
              <span className="text-[13px] text-muted-foreground">Take a photo or choose from your phone. Upright photos look best.</span>
            </button>
          </Card>

          <Card title="Details">
            <TextField label="Name" value={p.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Tiyumtaba wrap dress" />
            <TextArea
              label="Description"
              rows={5}
              value={p.description}
              onChange={(e) => set("description", e.target.value)}
              hint="The cloth, the cut and how it feels. The first sentence also shows in Google and when the link is shared."
            />
            <TextField
              label="Fit note"
              value={p.fitNote}
              onChange={(e) => set("fitNote", e.target.value)}
              placeholder="e.g. Adwoa is 5′7″ and wears UK 10."
              hint="Optional. Shown in italics after the description."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Category"
                value={p.category}
                onChange={(e) => set("category", e.target.value)}
                list="categories"
                placeholder="e.g. Women's dresses"
              />
              <datalist id="categories">
                {[...new Set(products.map((x) => x.category))].map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <Select
                label="For"
                value={p.gender}
                onChange={(e) => set("gender", e.target.value as AdminProduct["gender"])}
                options={[
                  { value: "women", label: "Women" },
                  { value: "men", label: "Men" },
                  { value: "unisex", label: "Everyone" },
                ]}
              />
            </div>
          </Card>

          <Card title="Price">
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyField label="Price" value={p.price || null} onChange={(v) => set("price", v ?? 0)} />
              {p.salePrice !== null && (
                <MoneyField
                  label="Sale price"
                  value={p.salePrice}
                  onChange={(v) => set("salePrice", v ?? 0)}
                  hint="The regular price shows crossed out."
                />
              )}
            </div>
            <Toggle
              label="On sale"
              checked={p.salePrice !== null}
              onChange={(on) => set("salePrice", on ? Math.round(p.price * 0.8) : null)}
            />
            {effective > 0 && (
              <p className="rounded-md bg-muted px-3 py-2.5 text-[14px] leading-relaxed">
                Shoppers abroad see{" "}
                {settings.currencies.map((c, i) => (
                  <span key={c.code}>
                    {i > 0 && " · "}
                    <strong className="font-semibold tabular-nums">{money(convert(effective, c, settings.bufferPercent), c.code)}</strong>
                  </span>
                ))}
                . <Link href="/admin/settings/currencies" className="underline underline-offset-2">Exchange rates</Link>
              </p>
            )}
          </Card>

          <Card title="Sizes">
            <Select
              label="Size chart"
              value={p.sizeChart}
              onChange={(e) => setDraft({ ...p, sizeChart: e.target.value as AdminProduct["sizeChart"], sizes: [] })}
              options={[
                { value: "women", label: "Women's chart" },
                { value: "men", label: "Men's chart" },
                { value: "none", label: "No size chart (one size, accessories)" },
              ]}
              hint={
                p.sizeChart === "men" && sizeCharts.men.rows.length === 0 ? (
                  <>
                    The men&apos;s chart is still empty. <Link href="/admin/content/size-charts" className="underline">Fill it in</Link>.
                  </>
                ) : undefined
              }
            />
            <fieldset className="flex flex-col gap-2">
              <legend className="pb-2 text-sm font-medium">Sizes it comes in</legend>
              <ToggleGroup
                type="multiple"
                variant="outline"
                spacing={2}
                aria-label="Sizes it comes in"
                value={p.sizes}
                // Kept in the chart's order, whichever was tapped first.
                onValueChange={(v) => set("sizes", sizeOptions.filter((x) => v.includes(x)))}
                className="w-full flex-wrap"
              >
                {sizeOptions.map((s) => (
                  <ToggleGroupItem key={s} value={s} className={`min-w-14 ${chosenClass}`}>
                    {s}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <div className="flex gap-2 pt-1">
                <Input
                  aria-label="Another size"
                  placeholder="Another size, e.g. UK 20"
                  className="max-w-60"
                  value={newSize}
                  onChange={(e) => setNewSize(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={!newSize.trim()}
                  onClick={() => {
                    set("sizes", [...new Set([...p.sizes, newSize.trim()])]);
                    setNewSize("");
                  }}
                >
                  Add
                </Button>
              </div>
            </fieldset>
          </Card>

          <Card title="Care">
            <Toggle
              label="Use the shop's usual care instructions"
              hint={defaultCare.join(" ")}
              checked={p.care === null}
              onChange={(on) => set("care", on ? null : [...defaultCare])}
            />
            {p.care !== null && (
              <TextArea
                label="Care instructions"
                hint="One instruction per line."
                value={p.care.join("\n")}
                onChange={(e) => set("care", e.target.value.split("\n"))}
              />
            )}
          </Card>

          <Card
            title="Questions before buying"
            aside={<span className="text-[13px] text-muted-foreground">Shown above the shop-wide ones</span>}
          >
            {p.faqs.map((f, i) => (
              <div key={i} className="flex flex-col gap-3 border-b border-border pb-4">
                <TextField
                  label={`Question ${i + 1}`}
                  value={f.q}
                  onChange={(e) => set("faqs", p.faqs.map((x, k) => (k === i ? { ...x, q: e.target.value } : x)))}
                />
                <TextArea
                  label="Answer"
                  rows={2}
                  value={f.a}
                  onChange={(e) => set("faqs", p.faqs.map((x, k) => (k === i ? { ...x, a: e.target.value } : x)))}
                />
                <Button type="button" variant="ghost" className="self-start text-destructive hover:text-destructive" onClick={() => set("faqs", p.faqs.filter((_, k) => k !== i))}>
                  Remove question
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" className="self-start" onClick={() => set("faqs", [...p.faqs, { q: "", a: "" }])}>
              <PlusIcon />
              Add a question
            </Button>
          </Card>

          <Card title="Search and sharing">
            <TextField
              label="Web address"
              value={p.slug}
              placeholder={slugify(p.name) || "made-from-the-name"}
              onChange={(e) => set("slug", slugify(e.target.value))}
              hint={`mottama.com/products/${p.slug || slugify(p.name) || "…"}`}
            />
            <TextField
              label="Title in Google"
              value={p.seoTitle}
              placeholder={p.name ? `${p.name} - Mottama` : ""}
              onChange={(e) => set("seoTitle", e.target.value)}
              hint={`${(p.seoTitle || `${p.name} - Mottama`).length} of about 60 characters. Leave empty to use the name.`}
            />
            <TextArea
              label="Description in Google"
              rows={2}
              value={p.seoDescription}
              onChange={(e) => set("seoDescription", e.target.value)}
              hint={`${p.seoDescription.length} of about 155 characters. Leave empty to use the first sentence of the description.`}
            />
          </Card>
        </div>

        <div className="flex flex-col gap-4 md:gap-6 lg:sticky lg:top-6">
          <Card title="On the shop">
            <Choices
              label="Status"
              value={p.status}
              onChange={(v) => set("status", v)}
              options={[
                { value: "draft", label: "Draft" },
                { value: "live", label: "Live" },
              ]}
            />
            <p className="text-[13px] text-muted-foreground">
              {p.status === "live"
                ? "Shoppers can see and buy it."
                : p.status === "draft"
                  ? "Only you can see it. Switch to Live when it's ready."
                  : "Archived: hidden from the shop, kept for past orders."}
            </p>
          </Card>

          <Card title="Stock">
            <Toggle
              label="Count stock"
              hint="The shop shows “Only 2 left” and stops selling at zero."
              checked={p.trackStock}
              onChange={(v) => set("trackStock", v)}
            />
            {p.trackStock ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium" id="qty">
                    In stock (all sizes)
                  </span>
                  <div className="flex items-center gap-2" role="group" aria-labelledby="qty">
                    <Button type="button" variant="outline" size="icon" className="text-lg" aria-label="One fewer" onClick={() => set("stock", Math.max(0, p.stock - 1))}>
                      −
                    </Button>
                    <Input
                      aria-labelledby="qty"
                      inputMode="numeric"
                      className="w-20 text-center tabular-nums"
                      value={p.stock}
                      onChange={(e) => set("stock", Number(e.target.value.replace(/\D/g, "")) || 0)}
                    />
                    <Button type="button" variant="outline" size="icon" className="text-lg" aria-label="One more" onClick={() => set("stock", p.stock + 1)}>
                      +
                    </Button>
                  </div>
                </div>
                <TextField
                  label="Warn me when it gets down to"
                  inputMode="numeric"
                  value={p.lowStockAt}
                  onChange={(e) => set("lowStockAt", Number(e.target.value.replace(/\D/g, "")) || 0)}
                />
              </div>
            ) : (
              <Toggle
                label="Sold out"
                hint="Switch on by hand when there are none left."
                checked={p.soldOut}
                onChange={(v) => set("soldOut", v)}
              />
            )}
          </Card>

          <Card title="Collections">
            <div className="-my-2 flex flex-col">
              {collections.map((c) => (
                <Checkbox
                  key={c.id}
                  label={c.name}
                  hint={c.visible ? undefined : "Hidden from the shop"}
                  checked={p.collectionIds.includes(c.id)}
                  onChange={(on) =>
                    set("collectionIds", on ? [...p.collectionIds, c.id] : p.collectionIds.filter((x) => x !== c.id))
                  }
                />
              ))}
            </div>
          </Card>

          {!isNew && p.status !== "archived" && (
            <div className="flex flex-col gap-2">
              <ConfirmButton
                label="Archive product"
                confirmLabel="Yes, archive it"
                description="It disappears from the shop. Past orders still show it, and you can bring it back later."
                onConfirm={async () => {
                  const result = await saveProduct({ ...p, status: "archived" });
                  if (!result.ok) setPhotoError(result.error);
                }}
              />
              <p className="text-[13px] text-muted-foreground">Hides it from the shop. Past orders still show it, and you can bring it back.</p>
            </div>
          )}
          {p.status === "archived" && (
            <Button type="button" variant="outline" onClick={() => set("status", "draft")}>
              Bring back as a draft
            </Button>
          )}
        </div>
      </div>

      {problems.length > 0 && dirty && (
        <ul className="mt-6 flex flex-col gap-1 rounded-md border border-sale/30 bg-sale/5 px-4 py-3 text-[14px] text-destructive" aria-live="polite">
          {problems.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      <SaveBar
        dirty={dirty && problems.length === 0}
        onSave={save}
        onDiscard={isNew ? undefined : discard}
        saveLabel={isNew ? "Add product" : "Save changes"}
        saveFailureMessage="The save request failed. Retry the save, or refresh to retry."
      />
    </>
  );
}
