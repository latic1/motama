"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ShopProduct as Product } from "../lib/catalog-types";
import { CloseIcon } from "./icons";
import { ProductCard } from "./sections";
import { useFocusTrap } from "../lib/useFocusTrap";
import type { ShopRates } from "../lib/content-types";
import { convert, formatMoney, useCurrency, type Currency } from "../lib/currency";
import { useShopRates } from "./ShopContent";

// Card widths next to the filter sidebar: 3 across from 1440px (about 352px),
// 2 across from 1024px (up to about 40% of the window), 3 across on tablets.
const FILTER_GRID_SIZES =
  "(min-width: 1440px) 360px, (min-width: 1024px) 40vw, (min-width: 810px) 33vw, 100vw";

type Sort = "featured" | "price-asc" | "price-desc" | "name";

// Filter by the shop's main collections (from the database).
const collections = [
  { id: "women", label: "Women" },
  { id: "men", label: "Men" },
];

// Price bands in the shopper's currency, on round numbers for each one.
const bandEdges: Record<Currency, [number, number, number]> = {
  GHS: [1500, 4500, 9000],
  USD: [100, 300, 600],
  GBP: [75, 250, 500],
  EUR: [100, 300, 600],
};
/** The bands as numbers only, for matching products. */
function priceBands(code: Currency) {
  const [a, b, c] = bandEdges[code];
  return [
    { id: "band-1", min: 0, max: a },
    { id: "band-2", min: a, max: b },
    { id: "band-3", min: b, max: c },
    { id: "band-4", min: c, max: Infinity },
  ];
}

/** The bands with their labels, formatted once per currency. */
const rangeCache = new Map<Currency, { id: string; label: string; min: number; max: number }[]>();
function priceRanges(code: Currency) {
  let ranges = rangeCache.get(code);
  if (!ranges) {
    const m = (n: number) => formatMoney(n, code);
    ranges = priceBands(code).map((r) => ({
      ...r,
      label: r.min === 0 ? `Under ${m(r.max)}` : r.max === Infinity ? `${m(r.min)} and up` : `${m(r.min)} – ${m(r.max)}`,
    }));
    rangeCache.set(code, ranges);
  }
  return ranges;
}

const sorts: { id: Sort; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name", label: "Name: A–Z" },
];

type Filters = { collections: string[]; prices: string[]; onSale: boolean };
const NONE: Filters = { collections: [], prices: [], onSale: false };

function matches(p: Product, f: Filters, code: Currency, rates: ShopRates) {
  const inCollection =
    f.collections.length === 0 ||
    collections.some((c) => f.collections.includes(c.id) && p.collections.includes(c.id));
  if (f.prices.length > 0) {
    const price = convert(p.price, code, rates);
    const inPrice = priceBands(code).some(
      (r) => f.prices.includes(r.id) && price >= r.min && price < r.max,
    );
    if (!inPrice) return false;
  }
  return inCollection && (!f.onSale || p.compareAt !== undefined);
}

const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

/* ---------- Sidebar panel (also used inside the mobile drawer) ---------- */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="group border-b border-surface py-5 first:pt-0">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium tracking-[0.06em] uppercase [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="text-lg leading-none font-light">
          <span className="group-open:hidden">+</span>
          <span className="hidden group-open:inline">−</span>
        </span>
      </summary>
      <div className="flex flex-col gap-3 pt-4">{children}</div>
    </details>
  );
}

function Check({
  checked,
  onChange,
  label,
  count,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  count: number;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 text-sm ${count === 0 && !checked ? "text-black/60" : ""}`}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="size-4 cursor-pointer accent-black" />
      <span className="flex-1">{label}</span>
      <span className="text-xs text-muted">{count}</span>
    </label>
  );
}

function FilterPanel({
  products,
  filters,
  setFilters,
}: {
  products: Product[];
  filters: Filters;
  setFilters: (f: Filters) => void;
}) {
  // Counts show how many products each option would give, with the other filters applied.
  const code = useCurrency();
  const rates = useShopRates();
  const countWith = (next: Filters) => products.filter((p) => matches(p, next, code, rates)).length;

  return (
    <div className="flex flex-col">
      <Section title="Collection">
        {collections.map((c) => (
          <Check
            key={c.id}
            label={c.label}
            checked={filters.collections.includes(c.id)}
            onChange={() => setFilters({ ...filters, collections: toggle(filters.collections, c.id) })}
            count={countWith({ ...filters, collections: [c.id] })}
          />
        ))}
      </Section>
      <Section title="Price">
        {priceRanges(code).map((r) => (
          <Check
            key={r.id}
            label={r.label}
            checked={filters.prices.includes(r.id)}
            onChange={() => setFilters({ ...filters, prices: toggle(filters.prices, r.id) })}
            count={countWith({ ...filters, prices: [r.id] })}
          />
        ))}
      </Section>
      <Section title="Availability">
        <Check
          label="On sale"
          checked={filters.onSale}
          onChange={() => setFilters({ ...filters, onSale: !filters.onSale })}
          count={countWith({ ...filters, onSale: true })}
        />
      </Section>
    </div>
  );
}

/* ---------- Page body ---------- */

/** Product grid with a left filter sidebar (a drawer on smaller screens) and sorting. */
export function FilterableProductGrid({ products }: { products: Product[] }) {
  const [filters, setFilters] = useState<Filters>(NONE);
  const [sort, setSort] = useState<Sort>("featured");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  useFocusTrap(drawerRef, drawerOpen);

  const code = useCurrency();
  const rates = useShopRates();
  const filtered = useMemo(() => {
    const list = products.filter((p) => matches(p, filters, code, rates));
    if (sort === "price-asc") return [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") return [...list].sort((a, b) => b.price - a.price);
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [products, filters, sort, code, rates]);

  const active = [
    ...filters.collections.map((id) => ({
      key: `c-${id}`,
      label: collections.find((c) => c.id === id)!.label,
      remove: () => setFilters({ ...filters, collections: toggle(filters.collections, id) }),
    })),
    ...filters.prices.map((id) => ({
      key: `p-${id}`,
      label: priceRanges(code).find((r) => r.id === id)!.label,
      remove: () => setFilters({ ...filters, prices: toggle(filters.prices, id) }),
    })),
    ...(filters.onSale
      ? [{ key: "sale", label: "On sale", remove: () => setFilters({ ...filters, onSale: false }) }]
      : []),
  ];

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    // The drawer is hidden from the lg breakpoint up, so close it there too;
    // otherwise the page would stay scroll-locked behind an invisible drawer.
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onBreakpoint = (e: MediaQueryListEvent) => e.matches && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onBreakpoint);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onBreakpoint);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const countLabel = `${filtered.length} ${filtered.length === 1 ? "product" : "products"}`;

  return (
    <div className="gutter w-full pb-12">
      <div className="page-x flex gap-10 xl:gap-12">
        {/* Desktop sidebar */}
        <aside aria-label="Filters" className="hidden w-[220px] shrink-0 lg:block xl:w-[240px]">
          <div className="sticky top-[104px] flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">Filters</h2>
              {active.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFilters(NONE)}
                  className="cursor-pointer text-sm underline underline-offset-4 hover:text-sale"
                >
                  Clear all
                </button>
              )}
            </div>
            <FilterPanel products={products} filters={filters} setFilters={setFilters} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* Toolbar */}
          <div className="flex items-center justify-between gap-4 border-b border-surface pb-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-9 cursor-pointer items-center gap-2 rounded-full bg-black px-4 text-sm text-white lg:hidden"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Filters{active.length > 0 && ` (${active.length})`}
              </button>
              <p className="text-sm text-muted" aria-live="polite">
                {countLabel}
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <span className="hidden text-muted sm:inline">Sort by</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                aria-label="Sort products"
                className="h-9 cursor-pointer rounded-full bg-surface px-4 text-sm outline-none focus-visible:ring-1 focus-visible:ring-black"
              >
                {sorts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Active filter tags */}
          {active.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {active.map((a) => (
                <button
                  key={a.key}
                  type="button"
                  onClick={a.remove}
                  aria-label={`Remove filter ${a.label}`}
                  className="flex h-8 cursor-pointer items-center gap-2 rounded-full bg-surface pr-3 pl-4 text-sm transition-colors hover:bg-black/10"
                >
                  {a.label}
                  <CloseIcon className="size-2.5" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFilters(NONE)}
                className="ml-1 cursor-pointer text-sm underline underline-offset-4 hover:text-sale"
              >
                Clear all
              </button>
            </div>
          )}

          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => (
                <ProductCard key={p.slug} product={p} sizes={FILTER_GRID_SIZES} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 pt-12 pb-20 text-center">
              <p className="text-[24px] leading-[1.3]">No products match these filters.</p>
              <button
                type="button"
                onClick={() => setFilters(NONE)}
                className="cursor-pointer rounded-[2px] px-6 py-2.5 text-sm font-medium ring-1 ring-black transition-colors ring-inset hover:bg-black hover:text-white"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile / tablet drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div key="filters" className="fixed inset-0 z-[60] lg:hidden">
            <motion.button
              type="button"
              tabIndex={-1}
              aria-label="Close filters"
              className="absolute inset-0 cursor-default bg-black/40"
              onClick={() => setDrawerOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal
              aria-label="Filters"
              className="absolute inset-y-0 left-0 flex w-full max-w-[380px] flex-col bg-white"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
            >
              <div className="flex items-center justify-between border-b border-surface px-6 py-4">
                <h2 className="text-lg font-medium">Filters</h2>
                <button
                  type="button"
                  data-autofocus
                  aria-label="Close filters"
                  onClick={() => setDrawerOpen(false)}
                  className="flex size-10 cursor-pointer items-center justify-center rounded-full hover:bg-surface"
                >
                  <CloseIcon className="size-3.5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 pt-5">
                <FilterPanel products={products} filters={filters} setFilters={setFilters} />
              </div>
              <div className="flex gap-3 border-t border-surface px-6 py-4">
                <button
                  type="button"
                  onClick={() => setFilters(NONE)}
                  disabled={active.length === 0}
                  className="h-11 flex-1 cursor-pointer rounded-[2px] text-sm font-medium ring-1 ring-black ring-inset disabled:cursor-default disabled:opacity-40"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="h-11 flex-[2] cursor-pointer rounded-[2px] bg-black text-sm font-medium text-white"
                >
                  Show {countLabel}
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
