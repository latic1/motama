"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { ChevronIcon, PlusIcon } from "../_components/icons";
import { Badge, Chips, Empty, listClass, PageHeader, SearchBox, Select, Thumb } from "../_components/ui";
import { cedis } from "../_lib/format";
import { useAdmin } from "../_lib/store";
import type { AdminProduct } from "../_lib/types";

type Show = "all" | "live" | "draft" | "archived";
type Stock = "any" | "low" | "out" | "untracked" | "sale";

export function stockText(p: AdminProduct): { text: string; tone: "good" | "action" | "bad" | "quiet" } {
  if (!p.trackStock) return p.soldOut ? { text: "Sold out", tone: "bad" } : { text: "Not counted", tone: "quiet" };
  if (p.stock <= 0) return { text: "Sold out", tone: "bad" };
  if (p.stock <= p.lowStockAt) return { text: `${p.stock} left`, tone: "action" };
  return { text: `${p.stock} in stock`, tone: "good" };
}

export function ProductList() {
  const { products, collections } = useAdmin();
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [stock, setStock] = useState<Stock>((params.get("stock") as Stock) ?? "any");
  const [collection, setCollection] = useState("all");

  const visible = products.filter((p) => (show === "all" ? p.status !== "archived" : p.status === show));
  const count = (s: Show) => products.filter((p) => (s === "all" ? p.status !== "archived" : p.status === s)).length;
  const q = query.trim().toLowerCase();
  const list = visible.filter((p) => {
    if (q && !`${p.name} ${p.category}`.toLowerCase().includes(q)) return false;
    if (collection !== "all" && !p.collectionIds.includes(collection)) return false;
    const s = stockText(p);
    if (stock === "low") return s.tone === "action" || s.tone === "bad";
    if (stock === "out") return s.text === "Sold out";
    if (stock === "untracked") return !p.trackStock;
    if (stock === "sale") return p.salePrice !== null;
    return true;
  });

  return (
    <>
      <PageHeader
        title="Products"
        actions={
          <Link href="/admin/products/new" className={buttonVariants()}>
            <PlusIcon className="size-5" />
            Add product
          </Link>
        }
      />
      <div className="flex flex-col gap-3">
        <Chips
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: "all", label: "All", count: count("all") },
            { value: "live", label: "On the shop", count: count("live") },
            { value: "draft", label: "Drafts", count: count("draft") },
            { value: "archived", label: "Archived", count: count("archived") },
          ]}
        />
        <div className="flex flex-col gap-2 md:flex-row md:items-end">
          <SearchBox value={query} onChange={setQuery} placeholder="Search products" />
          <div className="grid grid-cols-2 gap-2 md:flex">
            <Select
              label="Collection"
              className="md:w-48"
              value={collection}
              onChange={(e) => setCollection(e.target.value)}
              options={[{ value: "all", label: "All collections" }, ...collections.map((c) => ({ value: c.id, label: c.name }))]}
            />
            <Select
              label="Stock and price"
              className="md:w-48"
              value={stock}
              onChange={(e) => setStock(e.target.value as Stock)}
              options={[
                { value: "any", label: "Any" },
                { value: "low", label: "Low or sold out" },
                { value: "out", label: "Sold out" },
                { value: "untracked", label: "Stock not counted" },
                { value: "sale", label: "On sale" },
              ]}
            />
          </div>
        </div>

        {list.length === 0 ? (
          <Empty title={products.length ? "No products match" : "No products yet"}>
            {products.length ? "Try a different search or filter." : "Add your first product to start selling."}
          </Empty>
        ) : (
          <ul className={listClass}>
            {list.map((p) => {
              const s = stockText(p);
              return (
                <li key={p.id}>
                  <Link href={`/admin/products/${p.id}`} className="group flex items-center gap-3 px-3 py-3 md:px-4">
                    <Thumb src={p.photos[0]?.src} alt="" size={44} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate text-[15px] font-medium group-hover:underline">{p.name}</span>
                      <span className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
                        {p.status === "draft" && <Badge tone="quiet">Draft</Badge>}
                        {p.status === "archived" && <Badge tone="quiet">Archived</Badge>}
                        <Badge tone={s.tone}>{s.text}</Badge>
                        <span className="hidden md:inline">{p.category}</span>
                      </span>
                    </div>
                    <div className="flex flex-col items-end text-[15px] tabular-nums">
                      {p.salePrice !== null ? (
                        <>
                          <span className="font-medium text-destructive">{cedis(p.salePrice)}</span>
                          <s className="text-[13px] text-muted-foreground">{cedis(p.price)}</s>
                        </>
                      ) : (
                        <span className="font-medium">{cedis(p.price)}</span>
                      )}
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
