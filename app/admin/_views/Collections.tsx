"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronIcon, CloseIcon, DownIcon, PlusIcon, UpIcon } from "../_components/icons";
import {
  Badge,
  btn,
  Card,
  ConfirmButton,
  Empty,
  PageHeader,
  SaveBar,
  Select,
  TextArea,
  TextField,
  Thumb,
  Toggle,
  useDraft,
} from "../_components/ui";
import { admin, newId, useAdmin } from "../_lib/store";
import type { Collection } from "../_lib/types";

export function CollectionList() {
  const { collections, products } = useAdmin();
  const router = useRouter();
  return (
    <>
      <PageHeader
        title="Collections"
        actions={
          <button
            type="button"
            className={btn.primary}
            onClick={() => {
              const id = newId("c-");
              admin.update((s) => ({
                ...s,
                collections: [
                  ...s.collections,
                  { id, name: "New collection", slug: "", description: "", visible: false, onHome: false, productIds: [] },
                ],
              }));
              router.push(`/admin/collections/${id}`);
            }}
          >
            <PlusIcon className="size-5" />
            New collection
          </button>
        }
      />
      <ul className="divide-y divide-black/10 rounded-[2px] border border-black/10 bg-white">
        {collections.map((c) => {
          const items = c.productIds.map((id) => products.find((p) => p.id === id)).filter(Boolean);
          return (
            <li key={c.id}>
              <Link href={`/admin/collections/${c.id}`} className="group flex items-center gap-3 px-3 py-3 md:px-4">
                <div className="flex -space-x-3">
                  {items.slice(0, 3).map((p) => (
                    <div key={p!.id} className="rounded-[2px] ring-2 ring-white">
                      <Thumb src={p!.photos[0]?.src} size={36} />
                    </div>
                  ))}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-[15px] font-medium group-hover:underline">{c.name}</span>
                  <span className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
                    {items.length} products
                    {!c.visible && <Badge tone="quiet">Hidden</Badge>}
                    {c.onHome && <Badge>On home page</Badge>}
                  </span>
                </div>
                <ChevronIcon className="size-4 text-black/30" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function CollectionEditorRoute() {
  const { id } = useParams<{ id: string }>();
  const { collections } = useAdmin();
  const c = collections.find((x) => x.id === id);
  if (!c)
    return (
      <>
        <PageHeader title="Collection not found" back={{ href: "/admin/collections", label: "Collections" }} />
        <Empty title="This collection doesn't exist">It may have been deleted.</Empty>
      </>
    );
  return <CollectionEditor source={c} />;
}

function CollectionEditor({ source }: { source: Collection }) {
  const router = useRouter();
  const { products } = useAdmin();
  const { draft: c, setDraft, dirty, discard } = useDraft(source);
  const set = <K extends keyof Collection>(k: K, v: Collection[K]) => setDraft({ ...c, [k]: v });
  const [adding, setAdding] = useState("");
  const move = (i: number, by: number) => {
    const ids = [...c.productIds];
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    set("productIds", ids);
  };
  const notIn = products.filter((p) => p.status !== "archived" && !c.productIds.includes(p.id));

  return (
    <>
      <PageHeader back={{ href: "/admin/collections", label: "Collections" }} title={c.name || "Untitled collection"} />
      <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[1fr_320px]">
        <Card title={`Products (${c.productIds.length})`} aside={<span className="text-[13px] text-muted">Shown in this order</span>}>
          <div className="flex gap-2">
            <Select
              label="Add a product"
              className="flex-1"
              value={adding}
              onChange={(e) => setAdding(e.target.value)}
              options={[{ value: "", label: "Choose a product…" }, ...notIn.map((p) => ({ value: p.id, label: p.name }))]}
            />
            <button
              type="button"
              className={`${btn.secondary} self-end`}
              disabled={!adding}
              onClick={() => {
                set("productIds", [...c.productIds, adding]);
                setAdding("");
              }}
            >
              Add
            </button>
          </div>
          {c.productIds.length === 0 ? (
            <Empty title="No products yet">Add products here, or tick this collection on a product&apos;s page.</Empty>
          ) : (
            <ol className="-mx-1 divide-y divide-black/10">
              {c.productIds.map((id, i) => {
                const p = products.find((x) => x.id === id);
                if (!p) return null;
                return (
                  <li key={id} className="flex items-center gap-2 px-1 py-2">
                    <span className="w-6 text-right text-[13px] text-muted tabular-nums">{i + 1}</span>
                    <Thumb src={p.photos[0]?.src} size={32} />
                    <span className="min-w-0 flex-1 truncate text-[15px]">{p.name}</span>
                    <button type="button" className={btn.icon} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${p.name} up`}>
                      <UpIcon className="size-5" />
                    </button>
                    <button
                      type="button"
                      className={btn.icon}
                      disabled={i === c.productIds.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label={`Move ${p.name} down`}
                    >
                      <DownIcon className="size-5" />
                    </button>
                    <button
                      type="button"
                      className={`${btn.icon} text-sale`}
                      onClick={() => set("productIds", c.productIds.filter((x) => x !== id))}
                      aria-label={`Take ${p.name} out of this collection`}
                    >
                      <CloseIcon className="size-5" />
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>

        <div className="flex flex-col gap-4 md:gap-6">
          <Card title="Details">
            <TextField label="Name" value={c.name} onChange={(e) => set("name", e.target.value)} />
            <TextArea label="Description" rows={3} value={c.description} onChange={(e) => set("description", e.target.value)} />
            <Toggle label="Show on the shop" hint="Off: only you can see it, e.g. before a launch." checked={c.visible} onChange={(v) => set("visible", v)} />
            <Toggle label="Tile on the home page" checked={c.onHome} onChange={(v) => set("onHome", v)} />
          </Card>
          <ConfirmButton
            label="Delete collection"
            confirmLabel="Yes, delete it"
            onConfirm={() => {
              admin.update((s) => ({
                ...s,
                collections: s.collections.filter((x) => x.id !== c.id),
                products: s.products.map((p) => ({ ...p, collectionIds: p.collectionIds.filter((x) => x !== c.id) })),
              }));
              router.push("/admin/collections");
            }}
          />
        </div>
      </div>
      <SaveBar
        dirty={dirty}
        onDiscard={discard}
        onSave={() =>
          admin.update((s) => ({
            ...s,
            collections: s.collections.map((x) => (x.id === c.id ? c : x)),
            // Keep each product's own collection ticks in step with this list.
            products: s.products.map((p) => {
              const inIt = c.productIds.includes(p.id);
              const had = p.collectionIds.includes(c.id);
              if (inIt === had) return p;
              return { ...p, collectionIds: inIt ? [...p.collectionIds, c.id] : p.collectionIds.filter((x) => x !== c.id) };
            }),
          }))
        }
      />
    </>
  );
}
